# Independent solvers for the multiple-choice fresh problems

`gen_xcheck.py` compares number problems and worksheets with the Python module and skips multiple-choice problems. These solvers fill the gap:
each one reads only the printed prompt and the printed choices of one kind of problem, works the answer out from them, and compares it with
the marked choice. A second function reads the solution and says when it argues for another choice.

    for f in gen/mc_check/solve_*.py; do python3 $f 1500; done

Written for the check of December 30, 2026 (work/reviews/multiple_choice.md). When a kind changes its wording, its solver has to follow.
