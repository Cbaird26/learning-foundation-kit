/* Public Health Learning Foundation — the data dashboards (#data, #data-county, #data-surveillance, #data-outbreak).
   Every data set here is invented for learning. The numbers were generated once (work/dashdata/make_dash_data.py) and are
   fixed, so every learner sees the same data. Charts come from App.Viz (app_sim.js). Only the learner's filter choices are
   stored, in this browser. */
(function () {
  'use strict';
  const App = window.ToEApp;
  const { esc, $, $$ } = App;
  const V = App.Viz;
  const DATA = /*DATA*/{"county":{"ages":["0-14","15-44","45-64","65+"],"std":[0.2147,0.436832,0.222081,0.126387],"years":[2021,2022,2023,2024,2025],"hoods":["Northgate","Riverside","Old Mill","Eastview","Hillcrest","Southport"],"pop":{"Northgate":[[[1757,3763,2330,1309],[1843,3763,2221,1028]],[[1767,3812,2302,1312],[1854,3811,2194,1031]],[[1772,3807,2317,1330],[1859,3807,2208,1046]],[[1771,3847,2321,1342],[1858,3848,2211,1054]],[[1775,3858,2361,1335],[1862,3859,2251,1050]]],"Riverside":[[[1602,3423,1268,612],[1680,3423,1208,480]],[[1643,3464,1293,621],[1724,3463,1232,488]],[[1660,3510,1289,627],[1741,3511,1229,493]],[[1663,3567,1323,639],[1745,3568,1261,502]],[[1677,3588,1319,648],[1760,3589,1257,509]]],"Old Mill":[[[736,1605,1359,1150],[773,1606,1296,903]],[[729,1577,1345,1160],[764,1577,1283,912]],[[726,1587,1335,1137],[761,1588,1273,894]],[[724,1563,1321,1136],[759,1563,1258,892]],[[713,1559,1325,1123],[747,1559,1263,882]]],"Eastview":[[[1741,3239,1968,1255],[1827,3238,1876,987]],[[1737,3269,2018,1275],[1823,3269,1923,1001]],[[1777,3291,2033,1278],[1864,3291,1939,1004]],[[1772,3285,2032,1303],[1859,3284,1937,1024]],[[1787,3328,2064,1318],[1876,3328,1967,1035]]],"Hillcrest":[[[700,1558,1735,2302],[734,1559,1654,1809]],[[705,1566,1741,2318],[739,1565,1660,1822]],[[714,1569,1726,2317],[749,1570,1645,1820]],[[713,1571,1729,2318],[749,1570,1648,1821]],[[709,1573,1737,2333],[744,1573,1655,1833]]],"Southport":[[[1924,3308,1539,841],[2019,3309,1467,661]],[[1915,3317,1552,839],[2008,3317,1479,658]],[[1910,3364,1563,849],[2005,3364,1489,667]],[[1933,3360,1566,857],[2029,3360,1493,673]],[[1946,3403,1562,864],[2041,3404,1488,680]]]},"events":{"deaths":{"Northgate":[[[1,5,22,41],[1,6,22,49]],[[0,2,7,44],[0,5,16,48]],[[0,3,12,38],[1,5,22,57]],[[0,4,9,47],[2,6,19,48]],[[2,4,6,49],[0,5,16,42]]],"Riverside":[[[0,1,8,21],[0,9,17,23]],[[0,4,6,18],[0,11,7,30]],[[1,2,6,26],[0,3,7,29]],[[0,2,5,19],[0,4,12,24]],[[0,3,12,9],[1,6,14,18]]],"Old Mill":[[[0,2,11,61],[1,3,23,65]],[[1,1,6,57],[0,3,15,43]],[[0,2,7,55],[0,6,9,69]],[[0,2,15,37],[0,2,15,61]],[[0,2,6,58],[0,3,10,52]]],"Eastview":[[[0,1,9,29],[0,4,12,39]],[[1,1,8,43],[1,6,19,30]],[[0,3,10,41],[0,6,15,40]],[[0,0,7,36],[0,7,14,48]],[[0,1,11,35],[0,10,14,37]]],"Hillcrest":[[[0,1,10,81],[0,6,8,75]],[[0,1,12,60],[1,0,14,65]],[[0,0,9,78],[0,4,10,79]],[[0,2,3,59],[1,2,8,68]],[[0,3,7,81],[0,1,18,70]]],"Southport":[[[0,2,7,49],[1,5,18,54]],[[0,1,9,43],[0,12,15,39]],[[0,3,11,34],[0,9,14,35]],[[1,1,13,42],[0,7,10,32]],[[0,0,10,39],[2,4,13,43]]]},"asthma":{"Northgate":[[[16,25,17,2],[14,18,5,3]],[[17,29,16,4],[24,15,11,2]],[[10,29,10,9],[23,23,9,3]],[[14,25,9,2],[27,16,6,2]],[[13,26,10,9],[19,26,4,3]]],"Riverside":[[[13,24,10,2],[19,12,2,0]],[[16,37,13,2],[28,12,4,2]],[[14,25,12,1],[23,10,6,2]],[[18,23,11,4],[25,19,5,1]],[[10,26,5,0],[21,23,8,4]]],"Old Mill":[[[7,12,14,6],[12,6,0,4]],[[7,18,15,10],[26,15,7,2]],[[7,18,9,5],[17,13,8,3]],[[8,19,11,8],[20,8,3,9]],[[6,27,10,3],[20,12,7,2]]],"Eastview":[[[15,18,9,2],[14,9,5,2]],[[10,28,9,9],[19,15,10,2]],[[16,22,5,5],[22,10,12,5]],[[10,29,8,3],[21,9,7,2]],[[10,14,12,2],[14,10,6,1]]],"Hillcrest":[[[2,6,10,6],[10,5,3,7]],[[4,15,6,4],[4,5,6,2]],[[6,10,10,5],[6,6,5,5]],[[4,12,5,7],[5,6,0,4]],[[2,7,8,5],[9,5,4,2]]],"Southport":[[[20,56,20,9],[51,28,17,4]],[[29,60,14,8],[61,29,8,5]],[[30,56,24,7],[62,31,9,4]],[[19,43,12,4],[45,29,4,1]],[[22,37,20,7],[49,14,4,3]]]},"diabetes":{"Northgate":[[[0,7,29,19],[0,13,26,19]],[[0,11,21,19],[0,14,29,23]],[[2,10,23,26],[0,17,34,16]],[[1,14,32,15],[0,17,38,26]],[[1,6,25,22],[0,17,18,16]]],"Riverside":[[[2,12,16,6],[0,4,14,6]],[[1,9,8,4],[0,2,13,11]],[[1,13,15,5],[0,7,11,3]],[[0,7,15,12],[0,15,16,4]],[[0,10,15,15],[1,6,14,7]]],"Old Mill":[[[0,4,21,17],[0,3,20,25]],[[0,3,14,17],[0,9,22,21]],[[0,8,13,24],[1,5,24,16]],[[0,4,12,13],[0,7,22,25]],[[1,5,22,23],[0,7,17,15]]],"Eastview":[[[0,8,25,26],[1,11,28,12]],[[0,7,21,16],[0,11,31,19]],[[1,7,18,16],[0,9,31,11]],[[0,10,29,16],[0,11,25,19]],[[2,13,21,22],[1,11,31,20]]],"Hillcrest":[[[0,3,14,26],[0,1,21,31]],[[1,3,11,27],[1,8,31,27]],[[0,0,11,25],[0,3,20,28]],[[0,5,16,24],[0,5,24,20]],[[0,2,16,32],[1,1,18,37]]],"Southport":[[[1,6,13,17],[1,16,33,14]],[[0,10,19,19],[0,11,23,9]],[[3,4,18,20],[1,14,23,10]],[[1,8,25,16],[1,6,25,13]],[[1,16,27,11],[1,22,32,23]]]}}},"surveillance":{"regions":["North","Central","South"],"years":[2023,2024,2025],"lastWeek":48,"provisional":2,"series":{"enteric":{"North":{"2023":[1,2,2,0,2,2,1,0,3,4,4,1,4,1,4,2,3,5,5,5,3,2,3,4,3,7,5,3,3,3,1,4,5,4,1,2,5,4,6,0,6,2,1,3,3,1,3,3,2,2,2,4],"2024":[2,0,0,0,1,0,4,2,1,3,1,4,2,4,5,5,5,2,3,6,2,6,4,7,5,7,3,9,5,6,4,7,8,3,4,6,4,4,5,3,1,1,1,3,1,1,1,4,0,2,3,0],"2025":[2,1,0,0,1,2,3,3,1,2,1,0,2,2,3,5,4,0,2,3,3,8,10,6,9,3,7,7,6,6,4,9,4,2,1,0,10,1,2,5,2,3,3,1,3,1,1,0]},"Central":{"2023":[0,2,3,2,3,0,0,3,3,8,5,4,6,5,5,6,8,7,10,13,6,9,7,12,8,11,4,9,6,14,3,6,8,7,7,7,3,7,7,7,5,5,0,6,0,3,8,3,1,1,2,4],"2024":[3,2,0,3,1,4,2,8,1,2,5,7,5,6,4,6,8,8,4,10,11,7,12,10,7,4,10,9,5,3,7,5,6,8,8,9,5,6,10,5,10,2,7,2,4,1,1,2,3,0,3,3],"2025":[1,2,1,0,3,4,1,0,3,2,5,3,6,7,4,8,7,4,6,15,8,6,7,12,7,6,5,9,11,5,14,24,13,9,8,11,5,9,6,3,3,5,2,1,2,4,0,2]},"South":{"2023":[0,2,0,0,0,2,1,1,0,1,2,1,2,0,2,2,2,5,1,1,5,3,3,0,4,4,3,3,3,4,6,3,1,3,4,5,3,1,3,3,2,2,2,1,1,0,3,1,2,0,1,0],"2024":[1,1,0,1,0,0,2,1,1,3,3,8,3,2,2,1,1,5,3,3,3,2,3,1,3,5,3,2,1,5,5,2,3,4,2,7,4,2,1,0,1,1,2,1,2,1,1,0,2,0,0,2],"2025":[0,2,2,1,2,1,0,0,1,7,4,2,2,3,2,4,0,2,2,2,5,3,4,4,8,5,3,3,4,3,4,2,6,0,2,1,1,1,4,2,1,1,5,1,0,2,1,1]}},"ili":{"North":{"2023":[71,80,89,104,83,85,81,65,76,79,62,46,43,41,32,31,35,33,40,37,32,38,31,32,41,46,39,37,53,33,39,31,47,34,50,40,43,40,40,41,40,28,41,56,50,61,74,85,77,91,123,132],"2024":[83,87,102,100,110,139,104,131,83,116,95,87,69,68,47,64,53,39,32,40,39,40,35,35,32,42,45,32,45,29,30,49,29,41,36,28,45,32,29,25,47,35,50,38,52,46,45,75,63,93,90,79],"2025":[89,100,109,70,103,132,138,93,78,69,50,49,55,61,61,41,38,30,34,30,34,39,36,35,34,42,43,33,35,39,40,41,26,38,49,36,32,34,39,51,54,56,54,66,86,85,74,50]},"Central":{"2023":[153,133,140,130,154,140,130,103,120,92,107,77,91,68,72,72,51,69,72,45,87,65,43,46,58,80,75,47,56,67,66,56,45,58,59,59,69,58,70,74,63,67,86,72,74,104,103,118,139,191,161,207],"2024":[161,134,188,183,213,188,184,210,181,142,156,148,116,103,92,94,81,81,48,74,72,60,49,58,63,50,76,54,66,55,49,70,61,53,84,68,69,67,71,55,68,75,59,68,89,81,102,103,127,121,135,169],"2025":[130,156,157,215,155,191,186,162,136,121,92,73,95,83,76,49,98,65,70,74,80,64,74,58,64,67,60,57,67,56,71,61,60,69,61,59,73,66,63,83,57,67,105,126,120,176,118,74]},"South":{"2023":[65,58,55,71,72,68,49,69,57,47,31,44,36,34,39,23,29,30,26,30,27,28,18,26,27,31,21,22,23,37,31,19,27,40,29,29,29,28,20,22,26,29,35,37,37,31,54,52,43,64,83,85],"2024":[54,73,73,87,85,72,83,77,83,80,75,57,59,52,44,38,37,25,34,22,24,24,17,27,35,36,27,23,33,27,27,39,28,19,30,28,28,32,23,34,12,43,29,27,28,43,50,45,53,62,61,76],"2025":[54,73,69,64,76,93,81,58,73,74,54,39,32,33,27,32,30,22,35,25,23,38,28,31,23,12,27,25,32,26,26,20,28,28,24,31,27,31,26,43,41,40,43,52,53,68,41,39]}}},"population":{"North":214000,"Central":338000,"South":151000}},"outbreak":{"seed":97,"foods":["Roast turkey","Gravy","Mashed potatoes","Stuffing","Green beans","Coleslaw","Dinner rolls","Pumpkin pie"],"people":[{"age":46,"sex":"M","ate":[true,true,true,true,false,false,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":70,"sex":"F","ate":[true,true,true,true,false,false,true,false],"onset":13.0,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 7:00 a.m."},{"age":49,"sex":"M","ate":[true,true,true,false,false,false,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":35,"sex":"M","ate":[true,false,true,true,false,false,true,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":54,"sex":"F","ate":[false,false,false,true,true,false,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":68,"sex":"M","ate":[true,true,true,true,false,true,true,true],"onset":9.0,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 3:00 a.m."},{"age":19,"sex":"M","ate":[true,true,true,true,false,false,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":22,"sex":"F","ate":[true,true,true,true,false,false,true,true],"onset":13.0,"diarrhea":true,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 7:00 a.m."},{"age":57,"sex":"F","ate":[true,true,true,false,true,false,false,true],"onset":15.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 9:30 a.m."},{"age":13,"sex":"M","ate":[false,false,true,false,false,false,false,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":8,"sex":"M","ate":[true,true,true,true,true,false,true,false],"onset":8.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 2:30 a.m."},{"age":25,"sex":"F","ate":[true,false,false,true,false,true,true,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":64,"sex":"F","ate":[true,false,true,true,true,true,true,true],"onset":2.0,"diarrhea":false,"cramps":false,"nausea":true,"vomiting":false,"fever":false,"onsetText":"Sat 8:00 p.m."},{"age":35,"sex":"M","ate":[false,false,false,true,false,true,true,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":57,"sex":"F","ate":[true,false,true,false,false,false,false,true],"onset":11.0,"diarrhea":true,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 5:00 a.m."},{"age":24,"sex":"F","ate":[true,true,false,true,true,false,true,true],"onset":22.0,"diarrhea":true,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 4:00 p.m."},{"age":44,"sex":"F","ate":[true,true,false,false,true,true,true,false],"onset":15.0,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 9:00 a.m."},{"age":81,"sex":"F","ate":[true,true,true,false,false,false,false,true],"onset":12.0,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 6:00 a.m."},{"age":4,"sex":"M","ate":[true,true,true,true,true,true,true,true],"onset":12.0,"diarrhea":true,"cramps":true,"nausea":true,"vomiting":false,"fever":false,"onsetText":"Sun 6:00 a.m."},{"age":52,"sex":"F","ate":[true,true,true,false,false,true,true,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":83,"sex":"F","ate":[true,true,true,true,true,false,true,true],"onset":11.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 5:30 a.m."},{"age":83,"sex":"M","ate":[true,true,true,true,false,false,false,true],"onset":10.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 4:30 a.m."},{"age":62,"sex":"M","ate":[true,true,true,false,false,true,false,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":43,"sex":"F","ate":[true,true,true,true,true,true,true,false],"onset":20.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 2:30 p.m."},{"age":21,"sex":"F","ate":[false,true,true,true,true,false,true,false],"onset":6.0,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 12:00 a.m."},{"age":50,"sex":"F","ate":[false,false,true,true,true,true,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":70,"sex":"F","ate":[true,false,false,false,true,true,true,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":67,"sex":"F","ate":[false,false,false,true,false,true,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":45,"sex":"M","ate":[false,true,false,false,true,false,true,false],"onset":14.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 8:30 a.m."},{"age":37,"sex":"F","ate":[false,false,false,true,true,true,true,true],"onset":55.0,"diarrhea":false,"cramps":false,"nausea":true,"vomiting":true,"fever":true,"onsetText":"Tue 1:00 a.m."},{"age":68,"sex":"M","ate":[true,true,true,true,true,false,true,true],"onset":14.0,"diarrhea":true,"cramps":true,"nausea":true,"vomiting":false,"fever":false,"onsetText":"Sun 8:00 a.m."},{"age":10,"sex":"M","ate":[true,true,true,true,true,false,true,true],"onset":13.0,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 7:00 a.m."},{"age":33,"sex":"M","ate":[true,true,true,true,true,false,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":50,"sex":"F","ate":[true,true,true,true,true,true,true,true],"onset":12.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 6:30 a.m."},{"age":64,"sex":"M","ate":[true,true,true,true,false,true,true,false],"onset":12.0,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 6:00 a.m."},{"age":36,"sex":"F","ate":[true,true,true,false,true,true,false,true],"onset":11.0,"diarrhea":true,"cramps":true,"nausea":true,"vomiting":false,"fever":false,"onsetText":"Sun 5:00 a.m."},{"age":36,"sex":"M","ate":[true,true,true,true,false,true,true,true],"onset":19.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 1:30 p.m."},{"age":40,"sex":"F","ate":[true,true,true,true,true,false,true,false],"onset":11.0,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 5:00 a.m."},{"age":51,"sex":"M","ate":[true,false,true,true,false,false,true,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":24,"sex":"F","ate":[true,false,true,false,false,false,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":46,"sex":"M","ate":[true,true,true,true,true,true,true,true],"onset":14.5,"diarrhea":true,"cramps":true,"nausea":true,"vomiting":false,"fever":false,"onsetText":"Sun 8:30 a.m."},{"age":7,"sex":"F","ate":[false,true,false,false,false,true,true,true],"onset":14.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":true,"fever":false,"onsetText":"Sun 8:30 a.m."},{"age":65,"sex":"M","ate":[true,true,true,true,true,false,true,false],"onset":31.0,"diarrhea":false,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Mon 1:00 a.m."},{"age":11,"sex":"F","ate":[true,true,true,false,false,false,false,true],"onset":10.0,"diarrhea":true,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 4:00 a.m."},{"age":60,"sex":"F","ate":[true,true,true,false,true,false,true,true],"onset":11.5,"diarrhea":true,"cramps":true,"nausea":true,"vomiting":false,"fever":false,"onsetText":"Sun 5:30 a.m."},{"age":26,"sex":"M","ate":[true,false,true,false,true,true,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":50,"sex":"F","ate":[true,true,true,true,true,false,true,true],"onset":12.0,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 6:00 a.m."},{"age":84,"sex":"F","ate":[true,false,true,true,false,true,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":74,"sex":"M","ate":[true,false,true,true,true,false,true,true],"onset":13.0,"diarrhea":true,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 7:00 a.m."},{"age":66,"sex":"M","ate":[false,false,false,true,true,true,false,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":56,"sex":"F","ate":[true,true,true,true,false,false,true,true],"onset":7.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":true,"onsetText":"Sun 1:30 a.m."},{"age":32,"sex":"M","ate":[false,false,true,false,false,false,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":84,"sex":"M","ate":[true,false,false,true,false,true,false,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":20,"sex":"F","ate":[true,false,false,true,false,false,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":36,"sex":"M","ate":[true,false,false,true,false,false,true,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":25,"sex":"F","ate":[true,true,true,true,true,false,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":27,"sex":"F","ate":[true,false,false,true,true,true,true,true],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":61,"sex":"F","ate":[true,true,true,true,false,false,true,false],"onset":12.5,"diarrhea":true,"cramps":true,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 6:30 a.m."},{"age":78,"sex":"M","ate":[true,false,true,true,false,false,true,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":68,"sex":"M","ate":[true,true,false,true,true,true,true,true],"onset":16.5,"diarrhea":true,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 10:30 a.m."},{"age":36,"sex":"F","ate":[true,true,true,true,true,true,true,false],"onset":null,"diarrhea":false,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":""},{"age":27,"sex":"M","ate":[true,true,true,true,false,true,true,false],"onset":9.5,"diarrhea":true,"cramps":false,"nausea":false,"vomiting":false,"fever":false,"onsetText":"Sun 3:30 a.m."}]}}/*END DATA*/;
  const KEY = 'phlf-dash-v1';
  function loadPrefs() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function savePrefs(part, o) { const all = loadPrefs(); all[part] = o; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* storage unavailable */ } }

  // ---------- statistics ----------
  function lgamma(x) {
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
      12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1;
    let a = c[0];
    const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += c[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function gammaP(a, x) {                          // the regularized lower incomplete gamma function
    if (x <= 0) return 0;
    const lead = Math.exp(-x + a * Math.log(x) - lgamma(a));
    if (x < a + 1) {
      let ap = a, del = 1 / a, sum = del;
      for (let n = 0; n < 1000; n++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; }
      return sum * lead;
    }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 1000; i++) {
      const an = -i * (i - a);
      b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d; const del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-15) break;
    }
    return 1 - lead * h;
  }
  function gammaQuantile(a, p) {
    let lo = 0, hi = Math.max(10, a + 20 * Math.sqrt(a) + 20);
    while (gammaP(a, hi) < p) hi *= 2;
    for (let i = 0; i < 100; i++) { const mid = (lo + hi) / 2; if (gammaP(a, mid) < p) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  // the exact (Garwood) 95% interval for a Poisson count, as phstats.poisson_ci gives it
  function poissonCI(k) { return [k === 0 ? 0 : gammaQuantile(k, 0.025), gammaQuantile(k + 1, 0.975)]; }
  const sum = (arr) => arr.reduce((x, y) => x + y, 0);
  const mean = (arr) => sum(arr) / arr.length;
  function sd(arr) { const m = mean(arr); return Math.sqrt(arr.reduce((s, v) => s + (v - m) * (v - m), 0) / (arr.length - 1)); }
  function median(arr) { const s = arr.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; }
  const nf = (v, d) => (isFinite(v) ? Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/^-/, '−') : '–');
  const pct = (v, d) => (isFinite(v) ? (100 * v).toFixed(d == null ? 0 : d) + '%' : '–');
  const est = (x, d) => (x ? nf(x[0], d) + ' (' + nf(x[1], d) + ' to ' + nf(x[2], d) + ')' : '–');

  // ---------- shared page parts ----------
  function head(eyebrow, title, summary) {
    return '<div class="section"><span class="eyebrow">' + eyebrow + '</span><h1 class="lesson-title">' + esc(title) + '</h1>' +
      '<p class="lesson-summary">' + summary + '</p>' +
      '<div class="row sim-presets"><a class="btn btn-sm btn-quiet" href="#data">All dashboards</a></div></div>';
  }
  function select(id, label, options, value) {
    return '<label class="sim-f"><span>' + label + '</span><select id="' + id + '">' +
      options.map((o) => '<option value="' + esc(String(o[0])) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>';
  }
  function tabs(id, items, value) {
    return '<div class="tabs dash-tabs" role="group" aria-label="View" id="' + id + '">' +
      items.map((t) => '<button type="button" data-v="' + t[0] + '" aria-pressed="' + (t[0] === value) + '">' + esc(t[1]) + '</button>').join('') + '</div>';
  }
  function stat(n, t) { return '<div class="stat"><div class="n">' + n + '</div><div class="t">' + t + '</div></div>'; }
  function tools() {
    return '<div class="row sim-tools"><span class="spacer"></span><button type="button" class="btn btn-sm" data-act="copy">Copy as Python</button>' +
      '<button type="button" class="btn btn-sm" data-act="pad">Open in Python</button></div>';
  }
  function wireTools(root, py) {
    const c = $('[data-act="copy"]', root), p = $('[data-act="pad"]', root);
    if (c) c.addEventListener('click', (e) => V.copyText(py(), e.currentTarget));
    if (p) p.addEventListener('click', () => App.openInPad(py()));
  }
  const pyList = (arr) => '[' + arr.join(', ') + ']';

  // =====================================================================================================
  // Riverbend County: rates by neighborhood, age group and year
  // =====================================================================================================
  const C = DATA.county, STD = C.std, AGES = C.ages, HOODS = C.hoods, YEARS = C.years;
  const MEAS = {
    deaths: { name: 'Deaths', per: 100000, base: 'per 100,000 population per year', noun: 'deaths' },
    asthma: { name: 'Asthma emergency visits', per: 10000, base: 'per 10,000 population per year', noun: 'visits' },
    diabetes: { name: 'New diabetes diagnoses', per: 10000, base: 'per 10,000 population per year', noun: 'diagnoses' },
  };
  function county(measure, hoods, yIdx, sex) {
    const E = [0, 0, 0, 0], P = [0, 0, 0, 0];
    hoods.forEach((h) => yIdx.forEach((yi) => [0, 1].forEach((s) => {
      if (sex !== 'both' && (sex === 'f') !== (s === 0)) return;
      for (let a = 0; a < 4; a++) { E[a] += C.events[measure][h][yi][s][a]; P[a] += C.pop[h][yi][s][a]; }
    })));
    return { E, P };
  }
  // crude: exact Poisson interval; age-adjusted (direct, 2000 US standard): normal interval with variance sum w^2 d / n^2
  function rateOf(cell, kind) {
    const ev = sum(cell.E), py = sum(cell.P);
    if (kind === 'crude') { const ci = poissonCI(ev); return { ev, py, r: ev / py, lo: ci[0] / py, hi: ci[1] / py, v: ev / (py * py) }; }
    let r = 0, v = 0;
    for (let a = 0; a < 4; a++) if (cell.P[a] > 0) { r += STD[a] * cell.E[a] / cell.P[a]; v += STD[a] * STD[a] * cell.E[a] / (cell.P[a] * cell.P[a]); }
    const se = Math.sqrt(v);
    return { ev, py, r, lo: Math.max(0, r - 1.96 * se), hi: r + 1.96 * se, v };
  }
  function rateRatio(x, y, kind) {
    if (!(x.ev > 0 && y.ev > 0)) return null;
    const rr = x.r / y.r, s = kind === 'crude' ? Math.sqrt(1 / x.ev + 1 / y.ev) : Math.sqrt(x.v / (x.r * x.r) + y.v / (y.r * y.r));
    return [rr, Math.exp(Math.log(rr) - 1.96 * s), Math.exp(Math.log(rr) + 1.96 * s)];
  }
  function rateDiff(x, y) { const d = x.r - y.r, s = Math.sqrt(x.v + y.v); return [d, d - 1.96 * s, d + 1.96 * s]; }

  function countyState() {
    const p = Object.assign({ measure: 'deaths', years: 'all', sex: 'both', kind: 'adj', focus: 'Northgate', view: 'hoods' }, loadPrefs().county || {});
    if (!MEAS[p.measure]) p.measure = 'deaths';
    if (p.years !== 'all' && YEARS.indexOf(Number(p.years)) < 0) p.years = 'all';
    if (['both', 'f', 'm'].indexOf(p.sex) < 0) p.sex = 'both';
    if (p.kind !== 'crude') p.kind = 'adj';
    if (HOODS.indexOf(p.focus) < 0) p.focus = 'Northgate';
    if (['hoods', 'ages', 'trend'].indexOf(p.view) < 0) p.view = 'hoods';
    return p;
  }
  const yIdxOf = (p) => (p.years === 'all' ? YEARS.map((y, i) => i) : [YEARS.indexOf(Number(p.years))]);
  const yearsText = (p) => (p.years === 'all' ? YEARS[0] + '–' + YEARS[YEARS.length - 1] : String(p.years));
  const sexText = (p) => ({ both: 'both sexes', f: 'females', m: 'males' })[p.sex];
  const kindText = (p) => (p.kind === 'adj' ? 'age-adjusted' : 'crude');

  function countyPython(p) {
    const M = MEAS[p.measure], yIdx = yIdxOf(p);
    const lines = ['# Riverbend County (invented data): ' + M.name.toLowerCase() + ', ' + sexText(p) + ', ' + yearsText(p) + '.',
      '# For each neighborhood: the number of ' + M.noun + ' and the person-years in the age groups 0-14, 15-44, 45-64 and 65+.',
      'ages = ["0-14", "15-44", "45-64", "65+"]',
      'std = ' + pyList(STD) + '   # weights of the 2000 US standard population', '',
      'events = {'];
    HOODS.forEach((h) => { lines.push('    "' + h + '": ' + pyList(county(p.measure, [h], yIdx, p.sex).E) + ','); });
    lines.push('}', 'person_years = {');
    HOODS.forEach((h) => { lines.push('    "' + h + '": ' + pyList(county(p.measure, [h], yIdx, p.sex).P) + ','); });
    lines.push('}', '', 'per = ' + M.per + '   # rates ' + M.base, '',
      'for name in events:',
      '    d, n = events[name], person_years[name]',
      '    crude = sum(d) / sum(n) * per',
      '    adjusted = sum(w * di / ni for w, di, ni in zip(std, d, n)) * per',
      '    print(f"{name:10s} crude {crude:8.1f}   age-adjusted {adjusted:8.1f}")');
    return lines.join('\n') + '\n';
  }

  function countyPage() {
    const p = countyState();
    App.mount('<div class="wrap">' +
      head('Data dashboard · invented data', 'Riverbend County', 'Rates of deaths, asthma emergency visits and new diabetes diagnoses in six neighborhoods of an invented county, 2021–2025. Compare crude and age-adjusted rates, look inside the age groups, and follow the trends.') +
      '<div class="panel sim-panel"><div class="dash-filters">' +
      select('dc-measure', 'Measure', Object.keys(MEAS).map((k) => [k, MEAS[k].name]), p.measure) +
      select('dc-years', 'Years', [['all', '2021–2025 (all five)']].concat(YEARS.map((y) => [y, String(y)])), p.years) +
      select('dc-sex', 'Sex', [['both', 'Both sexes'], ['f', 'Female'], ['m', 'Male']], p.sex) +
      select('dc-kind', 'Rates', [['adj', 'Age-adjusted'], ['crude', 'Crude']], p.kind) +
      select('dc-focus', 'Neighborhood to compare with', HOODS.map((h) => [h, h]), p.focus) +
      '</div>' + tabs('dc-view', [['hoods', 'Neighborhoods'], ['ages', 'Age groups'], ['trend', 'Trend over time']], p.view) + '</div>' +
      '<div class="sim-out" id="dc-out"></div>' +
      '<div class="prose sim-help">' + App.md(COUNTY_ABOUT) + '</div></div>');
    const render = () => {
      ['measure', 'years', 'sex', 'kind', 'focus'].forEach((k) => { p[k] = $('#dc-' + k).value; });
      savePrefs('county', p);
      $$('#dc-view button').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === p.view)));
      $('#dc-years').disabled = p.view === 'trend';
      const out = $('#dc-out');
      out.innerHTML = p.view === 'hoods' ? countyHoods(p, out) : p.view === 'ages' ? countyAges(p) : countyTrend(p, out);
      V.wireTips(out);
      wireTools(out, () => countyPython(p));
    };
    $$('.dash-filters select').forEach((s) => s.addEventListener('change', render));
    $$('#dc-view button').forEach((b) => b.addEventListener('click', () => { p.view = b.getAttribute('data-v'); render(); }));
    render();
  }

  function countyHoods(p, out) {
    const M = MEAS[p.measure], yIdx = yIdxOf(p), per = M.per;
    const rows = HOODS.map((h) => { const cell = county(p.measure, [h], yIdx, p.sex); return { h, cell, r: rateOf(cell, p.kind) }; });
    const all = rateOf(county(p.measure, HOODS, yIdx, p.sex), p.kind);
    const ref = rows.find((x) => x.h === p.focus);
    const hi = rows.reduce((a, b) => (b.r.r > a.r.r ? b : a)), lo = rows.reduce((a, b) => (b.r.r < a.r.r ? b : a));
    const tiles = stat(nf(all.r * per, 1), 'county rate, ' + kindText(p) + ', ' + M.base) +
      stat(esc(hi.h), 'highest rate: ' + nf(hi.r.r * per, 1)) + stat(esc(lo.h), 'lowest rate: ' + nf(lo.r.r * per, 1)) +
      stat(nf(all.ev, 0), M.noun + ' in ' + nf(all.py, 0) + ' person-years');
    const top = Math.max(all.r, ...rows.map((x) => x.r.hi)) * per;
    const chart = V.barChart({
      label: kindText(p) + ' rates by neighborhood', W: Math.min(720, V.chartWidth(out)),
      bars: rows.map((x) => ({ name: x.h, v: x.r.r * per, lo: x.r.lo * per, hi: x.r.hi * per, hl: x.h === p.focus,
        tip: x.h + ': ' + nf(x.r.r * per, 1) + ' (95% CI ' + nf(x.r.lo * per, 1) + ' to ' + nf(x.r.hi * per, 1) + ')' })),
      y: { ticks: V.niceTicks(0, top * 1.05, 5), fmt: (v) => nf(v, 0), title: 'Rate ' + M.base.replace(' per year', '') },
      x: { title: 'Neighborhood', rotate: V.chartWidth(out) < 600 }, refs: [{ y: all.r * per, label: 'County ' + nf(all.r * per, 1) }], gap: 22,
      caption: M.name + ', ' + sexText(p) + ', ' + yearsText(p) + ': ' + kindText(p) + ' rates ' + M.base + (p.kind === 'adj' ? ' (direct method, 2000 US standard population)' : '') +
        ', with 95% confidence intervals. The highlighted bar is ' + esc(p.focus) + '; the line marks the county rate.',
    });
    const head = ['Neighborhood', 'Events', 'Person-years', 'Aged 65+', 'Rate', '95% CI', 'Rate ratio vs ' + esc(p.focus) + ' (95% CI)', 'Rate difference (95% CI)'];
    const tr = rows.map((x) => {
      const old = x.cell.P[3] / sum(x.cell.P);
      const isRef = x.h === p.focus;
      return [esc(x.h), nf(x.r.ev, 0), nf(x.r.py, 0), pct(old), nf(x.r.r * per, 1), nf(x.r.lo * per, 1) + ' to ' + nf(x.r.hi * per, 1),
        isRef ? '1 (reference)' : est(rateRatio(x.r, ref.r, p.kind), 2),
        isRef ? '0 (reference)' : est(rateDiff(x.r, ref.r).map((v) => v * per), 1)];
    });
    const allCell = county(p.measure, HOODS, yIdx, p.sex);
    tr.push(['County', nf(all.ev, 0), nf(all.py, 0), pct(allCell.P[3] / sum(allCell.P)), nf(all.r * per, 1), nf(all.lo * per, 1) + ' to ' + nf(all.hi * per, 1), '', '']);
    return '<div class="stats sim-stats n4">' + tiles + '</div>' + tools() + chart +
      '<details class="sim-table" open><summary>The numbers</summary>' + V.table(head, tr, 'dash-num') + '</details>';
  }

  function countyAges(p) {
    const M = MEAS[p.measure], yIdx = yIdxOf(p), per = M.per;
    const names = HOODS.concat(['County']);
    const cells = names.map((h) => county(p.measure, h === 'County' ? HOODS : [h], yIdx, p.sex));
    const t1 = V.table(['Neighborhood'].concat(AGES.map((a) => a + ' years')).concat(['Crude', 'Age-adjusted']),
      cells.map((c, i) => [esc(names[i])].concat(AGES.map((a, k) => nf(c.P[k] ? c.E[k] / c.P[k] * per : NaN, 1) + ' <span class="faint">(' + c.E[k] + ')</span>'))
        .concat([nf(rateOf(c, 'crude').r * per, 1), nf(rateOf(c, 'adj').r * per, 1)])), 'dash-num');
    const t2 = V.table(['Neighborhood'].concat(AGES.map((a) => a + ' years')).concat(['Person-years']),
      cells.map((c, i) => [esc(names[i])].concat(AGES.map((a, k) => pct(c.P[k] / sum(c.P), 1))).concat([nf(sum(c.P), 0)]))
        .concat([['2000 US standard population'].concat(STD.map((w) => pct(w, 1))).concat([''])]), 'dash-num');
    return '<p class="sim-note">' + esc(M.name) + ', ' + sexText(p) + ', ' + yearsText(p) + '.</p>' + tools() +
      '<h2 class="lab-h3">Rates in each age group, ' + esc(M.base) + '</h2><p class="sim-note">The number of ' + M.noun + ' is in parentheses. The age-adjusted rate weights the four age-specific rates by the standard population below.</p>' + t1 +
      '<h2 class="lab-h3">Who lives there: the population by age group</h2><p class="sim-note">Each neighborhood\'s person-years by age group, as a share of its total.</p>' + t2;
  }

  function countyTrend(p, out) {
    const M = MEAS[p.measure], per = M.per, W = V.chartWidth(out);
    const by = (hoods) => YEARS.map((y, yi) => rateOf(county(p.measure, hoods, [yi], p.sex), p.kind));
    const focus = by([p.focus]), all = by(HOODS);
    const series = HOODS.filter((h) => h !== p.focus).map((h) => ({ name: '', cls: 'ctx', thin: true, pts: by([h]).map((r, i) => ({ x: YEARS[i], y: r.r * per })) }));
    const tipOf = (name, r, i) => name + ', ' + YEARS[i] + ': ' + nf(r.r * per, 1) + ' (95% CI ' + nf(r.lo * per, 1) + ' to ' + nf(r.hi * per, 1) + ')';
    series.push({ name: 'County', cls: 's2', markers: 'small', pts: all.map((r, i) => ({ x: YEARS[i], y: r.r * per, tip: tipOf('County', r, i) })) });
    series.push({ name: p.focus, cls: 's1', markers: true, pts: focus.map((r, i) => ({ x: YEARS[i], y: r.r * per, tip: tipOf(p.focus, r, i) })) });
    const top = Math.max(...series.map((s) => Math.max(...s.pts.map((q) => q.y))), ...focus.map((r) => r.hi * per));
    const chart = V.lineChart({
      label: kindText(p) + ' rates by year', W: W, endLabels: W >= 600, legend: true,
      x: { min: YEARS[0] - 0.3, max: YEARS[YEARS.length - 1] + 0.3, ticks: YEARS.map((y) => ({ v: y, label: String(y) })), title: 'Year' },
      y: { ticks: V.niceTicks(0, top * 1.08, 5), fmt: (v) => nf(v, 0), title: 'Rate ' + M.base.replace(' per year', '') },
      series: series,
      caption: M.name + ', ' + sexText(p) + ': ' + kindText(p) + ' rates ' + M.base + ' in ' + esc(p.focus) + ' and the county, by year. Thin gray lines: the other five neighborhoods. Point at a marker for its 95% confidence interval.',
    });
    const tr = YEARS.map((y, i) => [String(y), nf(focus[i].r * per, 1), nf(focus[i].lo * per, 1) + ' to ' + nf(focus[i].hi * per, 1), nf(focus[i].ev, 0),
      nf(all[i].r * per, 1), nf(all[i].lo * per, 1) + ' to ' + nf(all[i].hi * per, 1)]);
    return tools() + chart + '<details class="sim-table"><summary>The numbers</summary>' +
      V.table(['Year', esc(p.focus), '95% CI', 'Events', 'County', '95% CI'], tr, 'dash-num') + '</details>';
  }

  const COUNTY_ABOUT = ['## About these data', '',
    'Riverbend County, its six neighborhoods and every number here are **invented** for learning; they are realistic in size but describe no real place. Population counts are person-years: the people living in a neighborhood each year, added over the years you choose. Southport lies along the port and the main freight truck route; at the start of 2024 the county moved the truck route away from Southport\'s homes and schools.', '',
    '**Rates.** A crude rate is the number of events divided by the person-years. An age-adjusted rate (the direct method) is $\\sum_i w_i r_i$: the age-specific rates $r_i$ weighted by the share $w_i$ of each age group in the 2000 US standard population (0–14 years 0.2147, 15–44 years 0.4368, 45–64 years 0.2221, 65 and older 0.1264), so neighborhoods with different age structures can be compared.', '',
    '**Intervals.** 95% confidence intervals are exact (Poisson) for crude rates. For an age-adjusted rate, with $d_i$ events and $n_i$ person-years in age group $i$, the interval is', '',
    '$$\\text{rate} \\pm 1.96\\sqrt{\\textstyle\\sum_i w_i^2 d_i / n_i^2}.$$', '',
    'A crude rate ratio with $a$ and $c$ events has the interval $\\exp(\\ln \\text{IRR} \\pm 1.96\\sqrt{1/a + 1/c})$; an age-adjusted ratio $R_1/R_0$ uses the variance of its logarithm,', '',
    '$$\\text{var}(\\ln R_1 - \\ln R_0) \\approx \\frac{\\text{var}(R_1)}{R_1^2} + \\frac{\\text{var}(R_0)}{R_0^2}.$$', '',
    'With small numbers of events a single year\'s rate is unstable: look at the interval before you read a change into it.'].join('\n');

  // =====================================================================================================
  // Surveillance: weekly reports against a baseline
  // =====================================================================================================
  const S = DATA.surveillance;
  const CONDS = {
    enteric: { name: 'Salmonellosis', long: 'Salmonellosis: reported cases', unit: 'cases' },
    ili: { name: 'Influenza-like illness', long: 'Influenza-like illness: emergency department visits', unit: 'visits' },
  };
  function weekly(cond, region, year) {
    if (region === 'all') return S.regions.map((r) => S.series[cond][r][year]).reduce((acc, arr) => acc.map((v, i) => v + arr[i]));
    return S.series[cond][region][year].slice();
  }
  function baseline(cond, region, k) {
    const y1 = weekly(cond, region, '2023'), y2 = weekly(cond, region, '2024'), cur = weekly(cond, region, '2025');
    return cur.map((c, i) => {
      const w = i + 1, vals = [];
      [y1, y2].forEach((arr) => { for (let d = -2; d <= 2; d++) { const ww = w + d; if (ww >= 1 && ww <= 52) vals.push(arr[ww - 1]); } });
      const m = mean(vals), s = sd(vals);
      return { w, c, m, s, thr: m + k * s, n: vals.length, above: c > m + k * s, prov: w > S.lastWeek - S.provisional };
    });
  }
  function survState() {
    const p = Object.assign({ cond: 'enteric', region: 'Central', k: '2' }, loadPrefs().surveillance || {});
    if (!CONDS[p.cond]) p.cond = 'enteric';
    if (p.region !== 'all' && S.regions.indexOf(p.region) < 0) p.region = 'Central';
    if (['2', '3'].indexOf(String(p.k)) < 0) p.k = '2';
    return p;
  }
  const regionText = (p) => (p.region === 'all' ? 'all three regions' : p.region + ' region');
  function survPython(p) {
    const c = CONDS[p.cond];
    return ['# Weekly ' + c.long.toLowerCase().replace(':', ',') + ', ' + regionText(p) + ' (invented data).',
      '# Weeks 1-52 of 2023 and 2024; 2025 runs to week ' + S.lastWeek + ', and its last ' + S.provisional + ' weeks are still incomplete.',
      'y2023 = ' + pyList(weekly(p.cond, p.region, '2023')),
      'y2024 = ' + pyList(weekly(p.cond, p.region, '2024')),
      'y2025 = ' + pyList(weekly(p.cond, p.region, '2025')), '',
      'import statistics',
      'k = ' + p.k + '   # flag a week above the baseline mean plus k standard deviations', '',
      'for week, count in enumerate(y2025, start=1):',
      '    # the same week and the two weeks on either side of it in the two earlier years',
      '    base = [y[w - 1] for y in (y2023, y2024) for w in range(week - 2, week + 3) if 1 <= w <= 52]',
      '    m, sd = statistics.mean(base), statistics.stdev(base)',
      '    flag = "above" if count > m + k * sd else ""',
      '    print(week, count, round(m, 1), round(m + k * sd, 1), flag)'].join('\n') + '\n';
  }
  function survPage() {
    const p = survState();
    App.mount('<div class="wrap">' +
      head('Data dashboard · invented data', 'Weekly surveillance', 'Three years of weekly reports of salmonellosis and of emergency visits for influenza-like illness in three regions of an invented state. Each week of 2025 is compared with a baseline from the same weeks of 2023 and 2024.') +
      '<div class="panel sim-panel"><div class="dash-filters">' +
      select('ds-cond', 'Condition', Object.keys(CONDS).map((k) => [k, CONDS[k].long]), p.cond) +
      select('ds-region', 'Region', S.regions.map((r) => [r, r]).concat([['all', 'All three regions']]), p.region) +
      select('ds-k', 'Flag a week above', [['2', 'the mean + 2 SD'], ['3', 'the mean + 3 SD']], p.k) +
      '</div></div><div class="sim-out" id="ds-out"></div><div class="prose sim-help">' + App.md(SURV_ABOUT) + '</div></div>');
    const render = () => {
      ['cond', 'region', 'k'].forEach((k) => { p[k] = $('#ds-' + k).value; });
      savePrefs('surveillance', p);
      const out = $('#ds-out'), W = V.chartWidth(out), c = CONDS[p.cond], k = Number(p.k);
      const b = baseline(p.cond, p.region, k);
      const complete = b.filter((x) => !x.prov), flagged = complete.filter((x) => x.above), last = complete[complete.length - 1];
      const cur = weekly(p.cond, p.region, '2025');
      const prevMean = (weekly(p.cond, p.region, '2023').slice(0, complete.length).reduce((s, v) => s + v, 0) + weekly(p.cond, p.region, '2024').slice(0, complete.length).reduce((s, v) => s + v, 0)) / 2;
      const tiles = stat(String(flagged.length), 'complete weeks of 2025 above the threshold' + (flagged.length ? ': week' + (flagged.length > 1 ? 's ' : ' ') + flagged.map((x) => x.w).join(', ') : '')) +
        stat(nf(last.c, 0), 'week ' + last.w + ' (the latest complete week); threshold ' + nf(last.thr, 1)) +
        stat(nf(sum(cur.slice(0, complete.length)), 0), c.unit + ' in weeks 1–' + complete.length + ' of 2025 (2023–2024 average ' + nf(prevMean, 0) + ')');
      const top = Math.max(...b.map((x) => Math.max(x.c, x.thr)));
      const wTicks = [1, 10, 20, 30, 40, S.lastWeek].map((v) => ({ v, label: String(v) }));
      const chart1 = V.lineChart({
        label: 'Weekly counts in 2025 against the baseline', W: W, endLabels: false, legend: true,
        x: { min: 0.5, max: S.lastWeek + 0.5, ticks: wTicks, title: 'Week of 2025' },
        y: { ticks: V.niceTicks(0, top * 1.08, 5), fmt: (v) => nf(v, 0), title: 'Weekly ' + c.unit },
        bands: [{ x0: S.lastWeek - S.provisional + 0.5, x1: S.lastWeek + 0.5, label: 'incomplete' }],
        series: [
          { name: 'Baseline mean', cls: 'kept', thin: false, pts: b.map((x) => ({ x: x.w, y: x.m })) },
          { name: 'Threshold (mean + ' + k + ' SD)', cls: 'kept', dash: true, pts: b.map((x) => ({ x: x.w, y: x.thr })) },
          { name: '2025', cls: 's1', markers: 'small', pts: b.map((x) => ({ x: x.w, y: x.c, tip: 'Week ' + x.w + ': ' + x.c + ' ' + c.unit + '; baseline ' + nf(x.m, 1) + ', threshold ' + nf(x.thr, 1) + (x.prov ? ' (incomplete)' : '') })) },
          { name: 'Above the threshold', cls: 's2', noLine: true, markers: true, pts: flagged.map((x) => ({ x: x.w, y: x.c, tip: 'Week ' + x.w + ': ' + x.c + ' ' + c.unit + ', above the threshold of ' + nf(x.thr, 1) })) },
        ],
        caption: c.long + ', ' + regionText(p) + ', 2025. The baseline for each week is the mean of the same week and the two weeks on either side of it in 2023 and 2024; the dashed line is the threshold. The last ' + S.provisional + ' weeks are incomplete because reports arrive late.',
      });
      const yrs = ['2023', '2024', '2025'];
      const all3 = yrs.map((y) => weekly(p.cond, p.region, y));
      const top2 = Math.max(...all3.map((a) => Math.max(...a)));
      const chart2 = V.lineChart({
        label: 'Weekly counts in three years', W: W, endLabels: false, legend: true,
        x: { min: 1, max: 52, ticks: [1, 10, 20, 30, 40, 52].map((v) => ({ v, label: String(v) })), title: 'Week of the year' },
        y: { ticks: V.niceTicks(0, top2 * 1.08, 5), fmt: (v) => nf(v, 0), title: 'Weekly ' + c.unit },
        series: yrs.map((y, i) => ({ name: y, cls: 's' + (i + 1), pts: all3[i].map((v, j) => ({ x: j + 1, y: v })) })),
        hits: Array.from({ length: 52 }, (u, j) => ({ x: j + 1, tip: 'Week ' + (j + 1) + ': ' + yrs.map((y, i) => y + ' ' + (all3[i][j] != null ? all3[i][j] : '–')).join(', ') })),
        caption: c.long + ', ' + regionText(p) + ', week by week in each year (2025 to week ' + S.lastWeek + ').',
      });
      const tr = b.map((x) => ['Week ' + x.w, String(x.c), nf(x.m, 1), nf(x.s, 1), nf(x.thr, 1), x.prov ? 'incomplete' : (x.above ? 'above' : '')]);
      out.innerHTML = '<div class="stats sim-stats n3">' + tiles + '</div>' + tools() + '<h2 class="lab-h3">2025 against the baseline</h2>' + chart1 +
        '<details class="sim-table"><summary>The numbers</summary>' + V.table(['Week', 'Count', 'Baseline mean', 'SD', 'Threshold', 'Flag'], tr, 'dash-num') + '</details>' +
        '<h2 class="lab-h3">Three years, week by week</h2>' + chart2 +
        '<details class="sim-table"><summary>The numbers</summary>' + V.table(['Week'].concat(yrs), Array.from({ length: 52 }, (u, j) => ['Week ' + (j + 1)].concat(all3.map((a) => (a[j] != null ? String(a[j]) : '–')))), 'dash-num') + '</details>';
      V.wireTips(out);
      wireTools(out, () => survPython(p));
    };
    $$('.dash-filters select').forEach((s) => s.addEventListener('change', render));
    render();
  }
  const SURV_ABOUT = ['## About these data', '',
    'The three regions and every count here are **invented** for learning. Salmonellosis is a notifiable disease: laboratories and clinicians report each confirmed case to the health department. Influenza-like illness (fever with a cough or sore throat) is counted in syndromic surveillance from emergency department visits, without a laboratory test. The regions have about ' + nf(S.population.North, 0) + ' (North), ' + nf(S.population.Central, 0) + ' (Central) and ' + nf(S.population.South, 0) + ' (South) residents.', '',
    '**The baseline.** For each week of 2025, the baseline is the mean $\\bar{x}$ and standard deviation $s$ of the counts in the same week and the two weeks on either side of it in 2023 and 2024 (ten weeks; fewer at the start and end of the year). A week is flagged when its count is above $\\bar{x} + 2s$ (or $\\bar{x} + 3s$). This is a simple version of the historical-limits methods health departments use; with small counts and a skewed distribution, some flags are false alarms, and a past outbreak inside the baseline raises it.', '',
    '**Reporting delay.** Reports of a week keep arriving for several weeks, so the last ' + S.provisional + ' weeks shown are incomplete: a fall in the latest weeks may be an artifact of the delay.'].join('\n');

  // =====================================================================================================
  // Outbreak: the line list of a harvest supper
  // =====================================================================================================
  const O = DATA.outbreak, FOODS = O.foods, PEOPLE = O.people;
  const DEFS = {             // [label for the menu, full definition]
    outbreak: ['Diarrhea within 48 hours', 'diarrhea beginning within 48 hours after the supper began'],
    broad: ['Any stomach symptom within 72 hours', 'diarrhea, cramps, nausea or vomiting beginning within 72 hours after the supper began'],
  };
  function isCase(q, def) {
    if (q.onset == null) return false;
    if (def === 'broad') return q.onset <= 72 && (q.diarrhea || q.cramps || q.nausea || q.vomiting);
    return q.diarrhea && q.onset <= 48;
  }
  function twoByTwo(f, def, people) {
    const t = { a: 0, b: 0, c: 0, d: 0 };
    people.forEach((q) => { const ill = isCase(q, def); if (q.ate[f]) { if (ill) t.a++; else t.b++; } else if (ill) t.c++; else t.d++; });
    return t;
  }
  function measures(t) {
    const n1 = t.a + t.b, n0 = t.c + t.d, r1 = n1 ? t.a / n1 : NaN, r0 = n0 ? t.c / n0 : NaN, o = { n1, n0, r1, r0, rr: null, or: null, rd: null };
    if (t.a > 0 && t.c > 0) { const rr = r1 / r0, s = Math.sqrt(1 / t.a - 1 / n1 + 1 / t.c - 1 / n0); o.rr = [rr, Math.exp(Math.log(rr) - 1.96 * s), Math.exp(Math.log(rr) + 1.96 * s)]; }
    if (t.a > 0 && t.b > 0 && t.c > 0 && t.d > 0) { const or = t.a * t.d / (t.b * t.c), s = Math.sqrt(1 / t.a + 1 / t.b + 1 / t.c + 1 / t.d); o.or = [or, Math.exp(Math.log(or) - 1.96 * s), Math.exp(Math.log(or) + 1.96 * s)]; }
    if (n1 && n0) { const rd = r1 - r0, s = Math.sqrt(r1 * (1 - r1) / n1 + r0 * (1 - r0) / n0); o.rd = [rd, rd - 1.96 * s, rd + 1.96 * s]; }
    return o;
  }
  // the Mantel-Haenszel risk ratio, with the Greenland-Robins variance of its logarithm
  function mhRR(tables) {
    let num = 0, den = 0, vn = 0;
    tables.forEach((t) => {
      const n1 = t.a + t.b, n0 = t.c + t.d, n = n1 + n0;
      if (!n) return;
      num += t.a * n0 / n; den += t.c * n1 / n; vn += ((t.a + t.c) * n1 * n0 - t.a * t.c * n) / (n * n);
    });
    if (!(num > 0 && den > 0)) return null;
    const rr = num / den, s = Math.sqrt(vn / (num * den));
    return [rr, Math.exp(Math.log(rr) - 1.96 * s), Math.exp(Math.log(rr) + 1.96 * s)];
  }
  function clock(h) {                              // hours after 6:00 p.m. Saturday -> "Sun 2 a.m."
    const t = 18 + h, day = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed'][Math.floor(t / 24)], hh = ((t % 24) + 24) % 24;
    const whole = Math.floor(hh), mins = Math.round((hh - whole) * 60);
    return day + ' ' + (whole % 12 || 12) + (mins ? ':' + String(mins).padStart(2, '0') : '') + ' ' + (whole < 12 ? 'a.m.' : 'p.m.');
  }
  function outState() {
    const p = Object.assign({ def: 'outbreak', bin: '2', food: '1', strat: '' }, loadPrefs().outbreak || {});
    if (!DEFS[p.def]) p.def = 'outbreak';
    if (['1', '2', '4'].indexOf(String(p.bin)) < 0) p.bin = '2';
    if (!(Number(p.food) >= 0 && Number(p.food) < FOODS.length)) p.food = '1';
    if (p.strat !== '' && !(Number(p.strat) >= 0 && Number(p.strat) < FOODS.length)) p.strat = '';
    return p;
  }
  function outPython(p) {
    const lines = ['# The harvest supper outbreak (invented data). Case definition: ' + DEFS[p.def][1] + '.',
      'foods = [' + FOODS.map((f) => '"' + f + '"').join(', ') + ']',
      '# One row per attendee: age, sex, case (1 = yes), symptom onset in hours after 6:00 p.m. Saturday',
      '# (None if no symptoms), and the foods eaten (1 = ate) in the order of foods.',
      'attendees = ['];
    PEOPLE.forEach((q) => { lines.push('    (' + q.age + ', "' + q.sex + '", ' + (isCase(q, p.def) ? 1 : 0) + ', ' + (q.onset == null ? 'None' : q.onset) + ', (' + q.ate.map((x) => (x ? 1 : 0)).join(', ') + ')),'); });
    lines.push(']', '',
      'for j, food in enumerate(foods):',
      '    ate = [a for a in attendees if a[4][j]]',
      '    not_ate = [a for a in attendees if not a[4][j]]',
      '    r1 = sum(a[2] for a in ate) / len(ate)',
      '    r0 = sum(a[2] for a in not_ate) / len(not_ate)',
      '    rr = r1 / r0 if r0 > 0 else float("nan")',
      '    print(f"{food:16s} ate {r1:6.1%}   did not eat {r0:6.1%}   RR {rr:5.2f}")');
    return lines.join('\n') + '\n';
  }
  function outPage() {
    const p = outState();
    const foodOpts = FOODS.map((f, i) => [i, f]);
    App.mount('<div class="wrap">' +
      head('Data dashboard · invented data', 'An outbreak after a harvest supper', 'On a Saturday evening, ' + PEOPLE.length + ' people ate a harvest supper at an invented community center; by Sunday morning many had diarrhea and cramps. The health department interviewed every attendee. Draw the epidemic curve and find the food.') +
      '<div class="panel sim-panel"><div class="dash-filters">' +
      select('do-def', 'Case definition', Object.keys(DEFS).map((k) => [k, DEFS[k][0]]), p.def) +
      select('do-bin', 'Epidemic curve: hours in each bar', [['1', '1 hour'], ['2', '2 hours'], ['4', '4 hours']], p.bin) +
      select('do-food', 'Food to examine', foodOpts, p.food) +
      select('do-strat', 'Stratify by', [['', 'Do not stratify']].concat(foodOpts), p.strat) +
      '</div></div><div class="sim-out" id="do-out"></div><div class="prose sim-help">' + App.md(OUT_ABOUT) + '</div></div>');
    const render = () => {
      ['def', 'bin', 'food', 'strat'].forEach((k) => { p[k] = $('#do-' + k).value; });
      if (p.strat === p.food) p.strat = '';
      $('#do-strat').value = p.strat;
      savePrefs('outbreak', p);
      const out = $('#do-out'), W = V.chartWidth(out), bin = Number(p.bin), f = Number(p.food);
      const cases = PEOPLE.filter((q) => isCase(q, p.def)), on = cases.map((q) => q.onset);
      const tiles = stat(String(PEOPLE.length), 'people at the supper, all interviewed') + stat(String(cases.length), 'cases') +
        stat(pct(cases.length / PEOPLE.length), 'overall attack rate') +
        stat(nf(median(on), 1) + ' h', 'median time from the start of the meal to onset (range ' + nf(Math.min(...on), 1) + ' to ' + nf(Math.max(...on), 1) + ' h)');
      // epidemic curve
      const end = Math.max(24, Math.ceil((Math.max(...on) + 0.01) / bin) * bin), nb = end / bin, counts = new Array(nb).fill(0);
      on.forEach((h) => { counts[Math.min(nb - 1, Math.floor(h / bin))]++; });
      const curve = V.barChart({
        label: 'Epidemic curve: cases by time of onset', W: W, gap: 2,
        bars: counts.map((n, i) => ({ name: clock(i * bin), v: n, tip: clock(i * bin) + ' to ' + clock((i + 1) * bin) + ': ' + n + (n === 1 ? ' case' : ' cases') })),
        y: { ticks: V.niceTicks(0, Math.max(4, Math.max(...counts)), 4).filter((v) => Number.isInteger(v)), fmt: (v) => String(v), title: 'Cases' },
        x: { title: 'Time of onset (bars of ' + bin + (bin === 1 ? ' hour)' : ' hours)'), rotate: true, maxLabels: W < 600 ? 6 : 12 },
        caption: 'Cases by the time their first symptoms began; the supper began at 6:00 p.m. on Saturday. Point at a bar for its count.',
      });
      // attack rates by food
      const rows = FOODS.map((name, j) => {
        const t = twoByTwo(j, p.def, PEOPLE), m = measures(t);
        return [(j === f ? '<b>' + esc(name) + '</b>' : esc(name)), t.a + ' / ' + m.n1, pct(m.r1), t.c + ' / ' + m.n0, pct(m.r0), est(m.rr, 2)];
      });
      const foodTable = V.table(['Food', 'Ate: ill / total', 'Attack rate', 'Did not eat: ill / total', 'Attack rate', 'Risk ratio (95% CI)'], rows, 'dash-num');
      // the chosen food in detail
      const t = twoByTwo(f, p.def, PEOPLE), m = measures(t);
      const two = V.table(['', 'Ill', 'Well', 'Total', 'Attack rate'], [
        ['Ate ' + esc(FOODS[f].toLowerCase()), String(t.a), String(t.b), String(t.a + t.b), pct(m.r1, 1)],
        ['Did not eat', String(t.c), String(t.d), String(t.c + t.d), pct(m.r0, 1)],
        ['Total', String(t.a + t.c), String(t.b + t.d), String(PEOPLE.length), pct((t.a + t.c) / PEOPLE.length, 1)]], 'dash-num');
      const meas = '<ul class="sim-note dash-list"><li>Risk ratio ' + est(m.rr, 2) + '</li><li>Risk difference ' + (m.rd ? pct(m.rd[0], 1) + ' (' + pct(m.rd[1], 1) + ' to ' + pct(m.rd[2], 1) + ')' : '–') + '</li><li>Odds ratio ' + est(m.or, 2) + '</li></ul>';
      let strat = '';
      if (p.strat !== '') {
        const g = Number(p.strat), groups = [true, false].map((v) => PEOPLE.filter((q) => q.ate[g] === v));
        const ts = groups.map((ppl) => twoByTwo(f, p.def, ppl)), mh = mhRR(ts);
        const sr = ts.map((tt, i) => { const mm = measures(tt); return [(i === 0 ? 'Ate ' : 'Did not eat ') + esc(FOODS[g].toLowerCase()), tt.a + ' / ' + mm.n1 + ' (' + pct(mm.r1) + ')', tt.c + ' / ' + mm.n0 + ' (' + pct(mm.r0) + ')', est(mm.rr, 2)]; });
        strat = '<h2 class="lab-h3">' + esc(FOODS[f]) + ', stratified by ' + esc(FOODS[g].toLowerCase()) + '</h2>' +
          V.table(['Stratum', 'Ate ' + esc(FOODS[f].toLowerCase()) + ': ill / total', 'Did not eat: ill / total', 'Risk ratio (95% CI)'], sr, 'dash-num') +
          '<p class="sim-note">Crude risk ratio ' + est(m.rr, 2) + '; Mantel-Haenszel risk ratio across the two strata ' + est(mh, 2) + '. When the stratum-specific ratios are similar to each other but differ from the crude ratio, the second food confounded the crude comparison.</p>';
      }
      const symp = [['Diarrhea', 'diarrhea'], ['Abdominal cramps', 'cramps'], ['Nausea', 'nausea'], ['Vomiting', 'vomiting'], ['Fever', 'fever']]
        .map((s) => { const n = cases.filter((q) => q[s[1]]).length; return [s[0], String(n), pct(n / cases.length)]; });
      const list = V.table(['Attendee', 'Age', 'Sex', 'Case', 'Onset', 'Symptoms', 'Foods eaten'], PEOPLE.map((q, i) => [String(i + 1), String(q.age), q.sex, isCase(q, p.def) ? 'yes' : 'no', q.onset == null ? '' : clock(q.onset),
        ['diarrhea', 'cramps', 'nausea', 'vomiting', 'fever'].filter((k) => q[k]).join(', '), FOODS.filter((x, j) => q.ate[j]).map((x) => x.toLowerCase()).join(', ')]), 'dash-list-table');
      out.innerHTML = '<div class="stats sim-stats n4">' + tiles + '</div>' + tools() + '<h2 class="lab-h3">The epidemic curve</h2>' + curve +
        '<h2 class="lab-h3">Attack rates by food</h2>' + foodTable +
        '<h2 class="lab-h3">' + esc(FOODS[f]) + ' in detail</h2>' + two + meas + strat +
        '<h2 class="lab-h3">Symptoms of the ' + cases.length + ' cases</h2>' + V.table(['Symptom', 'Cases', 'Share'], symp, 'dash-num') +
        '<details class="sim-table"><summary>The line list (' + PEOPLE.length + ' attendees)</summary>' + list + '</details>';
      V.wireTips(out);
      wireTools(out, () => outPython(p));
    };
    $$('.dash-filters select').forEach((s) => s.addEventListener('change', render));
    render();
  }
  const OUT_ABOUT = ['## About these data', '',
    'The supper, the community center and all ' + PEOPLE.length + ' attendees are **invented** for learning. Every attendee was interviewed about symptoms and about each food on the menu; ages, sexes, onset times and food histories are in the line list. The investigators\' case definition was ' + DEFS.outbreak[1] + '; the broader one (' + DEFS.broad[1] + ') shows how a looser definition sweeps in illnesses with other causes.', '',
    '**Measures.** The attack rate is the share of people who became ill. The risk ratio compares the attack rate of those who ate a food ($a$ ill, $b$ well) with that of those who did not ($c$ ill, $d$ well), with the interval', '',
    '$$\\exp\\Big(\\ln \\text{RR} \\pm 1.96\\sqrt{\\tfrac{1}{a} - \\tfrac{1}{a+b} + \\tfrac{1}{c} - \\tfrac{1}{c+d}}\\Big).$$', '',
    'The odds ratio uses the Woolf interval and the risk difference the Wald interval. The Mantel-Haenszel risk ratio combines the strata $i$, with the Greenland-Robins interval:', '',
    '$$\\text{RR}_{MH} = \\frac{\\sum_i a_i(c_i + d_i)/n_i}{\\sum_i c_i(a_i + b_i)/n_i}.$$', '',
    'When a cell is zero, a ratio cannot be estimated (–).', '',
    'An epidemic curve with one sharp peak, all cases within about one incubation period, suggests a point source: one exposure at one time. A food with a high attack rate among those who ate it, a low attack rate among those who did not, and most cases having eaten it is the leading suspect; laboratory tests of the patients and the leftover food confirm it.'].join('\n');

  // =====================================================================================================
  // The list of dashboards
  // =====================================================================================================
  const CARDS = [
    ['#data-county', 'Riverbend County', 'Deaths, asthma emergency visits and new diabetes diagnoses in six neighborhoods over five years: crude and age-adjusted rates, rate ratios with confidence intervals, age groups and trends.', 'Rates and standardization'],
    ['#data-surveillance', 'Weekly surveillance', 'Weekly reports of salmonellosis and emergency visits for influenza-like illness in three regions, each week of 2025 against a baseline from earlier years.', 'Surveillance and aberration detection'],
    ['#data-outbreak', 'An outbreak after a harvest supper', 'The line list of a foodborne outbreak: the epidemic curve, attack rates and risk ratios for each food, stratification and the case definition.', 'Outbreak investigation'],
  ];
  App.route(/^data$/, () => {
    App.mount('<div class="wrap"><div class="section"><span class="eyebrow">Data dashboards</span><h1 class="lesson-title">Explore the data</h1>' +
      '<p class="lesson-summary">Three invented data sets to filter, chart and analyze. Every chart has its numbers in a table, and every view can be copied as Python lists for your own code.</p></div>' +
      '<div class="lab-grid">' + CARDS.map((c) => '<a class="lab-card" href="' + c[0] + '"><span class="lab-card-t">' + esc(c[1]) + '</span><span class="lab-card-d">' + esc(c[2]) + '</span><span class="lab-card-m">' + esc(c[3]) + '</span></a>').join('') + '</div>' +
      '<p class="sim-note">These data sets are invented for learning and describe no real place or people. For a real community, look for its health department\'s data pages.</p></div>');
  }, 'data');
  App.route(/^data-county$/, countyPage, 'data');
  App.route(/^data-surveillance$/, survPage, 'data');
  App.route(/^data-outbreak$/, outPage, 'data');

  App.Dash = { poissonCI, rateOf, rateRatio, rateDiff, county, baseline, twoByTwo, measures, mhRR, isCase, countyPython, survPython, outPython, clock };
})();
