"""A test of the tests: change one thing in each model solution of a programming course and list the changed programs that still
pass every test. A survivor is a rule that the prompt states and no test checks, or a harmless change: read each one.

    python3 toolkit/mutate.py CODE [week ...]        (project for the project; no week: the whole course)"""
import ast, copy, glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, 'toolkit'))
import lessonfmt

CMP={ast.Lt:ast.LtE,ast.LtE:ast.Lt,ast.Gt:ast.GtE,ast.GtE:ast.Gt,ast.Eq:ast.NotEq,ast.NotEq:ast.Eq,ast.Is:ast.IsNot,ast.IsNot:ast.Is}
BIN={ast.Add:ast.Sub,ast.Sub:ast.Add,ast.Mult:ast.Div,ast.Div:ast.Mult,ast.FloorDiv:ast.Div,ast.Mod:ast.Mult,ast.Pow:ast.Mult}
def itself(n, value):
    """Turn a node into the bare value it copied: x[:] becomes x (written x if True else x, which needs no change in its parent)."""
    n.__class__ = ast.IfExp
    n.test, n.body, n.orelse = ast.Constant(True), value, copy.deepcopy(value)
def mutants(src):
    tree=ast.parse(src); out=[]
    nodes=list(ast.walk(tree))
    def emit(desc,node,fn):
        t=copy.deepcopy(tree); n2=[x for x in ast.walk(t)][nodes.index(node)]
        fn(n2)
        try: s=ast.unparse(ast.fix_missing_locations(t)); compile(s,'m','exec'); out.append((f'line {getattr(node,"lineno","?")}: {desc}',s))
        except Exception: pass
    for nd in nodes:
        if isinstance(nd,ast.Compare):
            for i,o in enumerate(nd.ops):
                if type(o) in CMP: emit(f'{ast.unparse(nd)}  [{type(o).__name__}->{CMP[type(o)].__name__} #{i}]',nd,lambda n,i=i,o=o: n.ops.__setitem__(i,CMP[type(o)]()))
            if len(nd.ops)==1 and isinstance(nd.ops[0],ast.IsNot): emit(f'{ast.unparse(nd)} -> truth value',nd,lambda n:(setattr(n,'ops',[ast.NotIn()]),setattr(n,'comparators',[ast.parse('(None,0)',mode='eval').body])))
        if isinstance(nd,ast.BinOp) and type(nd.op) in BIN: emit(f'{ast.unparse(nd)}  [{type(nd.op).__name__}->{BIN[type(nd.op)].__name__}]',nd,lambda n: setattr(n,'op',BIN[type(n.op)]()))
        if isinstance(nd,ast.Constant) and isinstance(nd.value,(int,float)) and not isinstance(nd.value,bool):
            emit(f'constant {nd.value} -> {nd.value+1}',nd,lambda n: setattr(n,'value',n.value+1))
            if nd.value: emit(f'constant {nd.value} -> 0',nd,lambda n: setattr(n,'value',0))
        if isinstance(nd,ast.BoolOp): emit(f'{ast.unparse(nd)} [and<->or]',nd,lambda n: setattr(n,'op',ast.Or() if isinstance(n.op,ast.And) else ast.And()))
        if isinstance(nd,ast.Call) and isinstance(nd.func,ast.Name) and nd.func.id in('min','max'): emit(f'{ast.unparse(nd)} [min<->max]',nd,lambda n: setattr(n.func,'id','max' if n.func.id=='min' else 'min'))
        if isinstance(nd,ast.Call) and isinstance(nd.func,ast.Name) and nd.func.id=='abs': emit(f'{ast.unparse(nd)} [abs dropped]',nd,lambda n: setattr(n.func,'id','float'))
        # a copy that is not made: the program then changes the caller's own list
        if isinstance(nd,ast.Subscript) and isinstance(nd.ctx,ast.Load) and isinstance(nd.slice,ast.Slice) and nd.slice.lower is nd.slice.upper is nd.slice.step is None: emit(f'{ast.unparse(nd)} [no copy]',nd,lambda n: itself(n,n.value))
        if isinstance(nd,ast.Call) and isinstance(nd.func,ast.Name) and nd.func.id in('list','sorted') and len(nd.args)==1 and not nd.keywords and isinstance(nd.args[0],ast.Name): emit(f'{ast.unparse(nd)} [{nd.func.id} dropped]',nd,lambda n: itself(n,n.args[0]))
        if isinstance(nd,ast.Call) and isinstance(nd.func,ast.Attribute) and nd.func.attr=='copy' and not nd.args: emit(f'{ast.unparse(nd)} [no copy]',nd,lambda n: itself(n,n.func.value))
        if isinstance(nd,ast.Raise): emit('raise dropped',nd,lambda n: setattr(n,'exc',ast.parse('KeyError(1)',mode='eval').body))
        if isinstance(nd,ast.AugAssign): emit(f'{ast.unparse(nd)} [aug flipped]',nd,lambda n: setattr(n,'op',ast.Sub() if isinstance(n.op,ast.Add) else ast.Add()))
    return out


def code_items(path):
    for s in lessonfmt.parse_sections(open(path, encoding='utf-8').read()):
        if s['kind'] in ('practice', 'quiz', 'exam') and s['arg'] == 'code':
            yield s['line'], lessonfmt.build_item(s)


def result(it, src):
    req = {'mode': 'check', 'src': src, 'tests': it.get('tests', ''), 'expect': it.get('stdout'), 'stdin': it.get('stdin')}
    if it.get('cases'):
        req['cases'] = it['cases']
    try:
        p = subprocess.run([sys.executable, '-I', os.path.join(R, 'src', 'pyharness.py')], input=json.dumps(req), capture_output=True, text=True, timeout=12)
        return json.loads(p.stdout)['result'] if p.stdout.strip() else 'crash'
    except subprocess.TimeoutExpired:
        return 'timeout'


def main(argv):
    if not argv:
        sys.exit(__doc__)
    for w in argv[1:] or ['*']:
        pat = 'project.txt' if w == 'project' else '*.txt' if w == '*' else 'L%02d.txt' % int(w)
        for path in sorted(glob.glob(os.path.join(R, 'content', argv[0], pat))):
            for line, it in code_items(path):
                ms = mutants(it['model'])
                with ThreadPoolExecutor(4) as ex:
                    res = list(ex.map(lambda q: result(it, q[1]), ms))
                left = [d for (d, _), r in zip(ms, res) if r == 'pass']
                names = [n.name for n in ast.parse(it['model']).body if isinstance(n, ast.FunctionDef)] or ['a program']
                print('%s line %d %s: %d changed programs, %d pass' % (os.path.basename(path)[:-4], line, names[-1], len(ms), len(left)))
                for d in left:
                    print('     ', d)


if __name__ == '__main__':
    main(sys.argv[1:])
