"""Rides that are not in Amtrak's timetable feed. via: points the line bends through after a stop, so proposed lines stay on land. Stop: code, name, lat, lon, minutes from departure (None = estimated by distance), UTC offset, dwell."""
E,CT,MT,PT=-5,-6,-7,-8
def hm(d,h,m,off,base): return d*1440+h*60+m-off*60-base
def rel(dep_h,dep_m,off):
    base=dep_h*60+dep_m-off*60
    return base,lambda d,h,m,o:hm(d,h,m,o,base)
# 1869: published May 1869 timetable. Local times before standard zones: Omaha time on the Union Pacific, Sacramento time on the Central Pacific.
b69,t69=rel(16,20,CT)
PAST=[
dict(id='overland-1869',name='The Pacific Railroad',era='past',year=1869,src=[('3-1','First transcontinental')],utc=b69,mins=t69(4,13,20,PT),days=7,dwell=10,miles=1777,
 est='Times at the stops shown come from the first published timetable, May 1869. It predates standard time zones, so clock times are approximate.',sub='The first train across the West',
 stops=[('OMA9','Omaha, NE',41.256,-95.93,0,CT),('GRI9','Grand Island, NE',40.925,-98.34,t69(0,23,45,CT),CT),('NPL9','North Platte, NE',41.13,-100.76,t69(1,7,0,CT),CT),('JUL9','Julesburg, CO',40.99,-102.26,t69(1,10,30,CT),CT),('CYS9','Cheyenne, WY',41.13,-104.81,t69(1,16,15,CT),CT,15),('SHR9','Sherman Summit, WY',41.13,-105.39,t69(1,18,5,CT),CT),('LAR9','Laramie, WY',41.31,-105.59,t69(1,20,10,CT),CT),('RWL9','Rawlins, WY',41.79,-107.24,t69(2,3,15,CT),CT),('GRV9','Green River, WY',41.53,-109.47,None,CT),('ECH9','Echo, UT',40.97,-111.44,t69(2,21,15,CT),CT),('OGD9','Ogden, UT',41.22,-111.98,t69(3,0,0,CT),CT),('PRO9','Promontory Summit, UT',41.618,-112.55,t69(3,3,0,CT),CT,1050),('ELK9','Elko, NV',40.83,-115.76,t69(4,8,25,PT)-0,PT),('WIN9','Winnemucca, NV',40.97,-117.73,t69(4,16,10,PT),PT),('RNO9','Reno, NV',39.53,-119.81,t69(5,2,10,PT),PT),('TRU9','Truckee, CA',39.33,-120.18,t69(5,4,20,PT),PT),('COL9','Colfax, CA',39.10,-120.95,t69(5,9,50,PT),PT),('SAC9','Sacramento, CA',38.58,-121.50,t69(5,13,20,PT),PT)]),
]
PAST[0]['mins']=t69(5,13,20,PT)
b38,t38=rel(17,0,E)
PAST.append(dict(id='century-1938',name='20th Century Limited',era='past',year=1938,src=[('3-3','20th Century Limited')],utc=b38,mins=960,dwell=3,miles=961,
 est='Departure, arrival and Harmon are from the August 1938 timetable. Times at the other cities are estimated by distance; the train passed most of them without taking passengers.',sub='New York to Chicago in 16 hours',
 stops=[('GCT8','New York Grand Central, NY',40.7527,-73.9772,0,E),('HRM8','Harmon, NY',41.19,-73.88,46,E),('ALB8','Albany, NY',42.65,-73.75,None,E),('SYR8','Syracuse, NY',43.05,-76.15,None,E),('BUF8','Buffalo, NY',42.88,-78.87,None,E),('CLE8','Cleveland, OH',41.50,-81.69,None,E),('TOL8','Toledo, OH',41.65,-83.54,None,E),('WTL8','Waterloo, IN',41.43,-85.02,None,CT),('SOB8','South Bend, IN',41.68,-86.25,None,CT),('CHI8','Chicago La Salle Street, IL',41.8757,-87.6321,960,CT)]))
b35=13*60+360
PAST.append(dict(id='hiawatha-1935',name='The Hiawatha',era='past',year=1935,src=[('3-3','Hiawatha (Milwaukee')],utc=b35,mins=390,dwell=2,miles=410,
 est='The 6 hour 30 minute schedule and 75 minutes to Milwaukee are published. Times after Milwaukee are estimated by distance.',sub='Steam at 100 miles an hour',
 stops=[('CHI5','Chicago, IL',41.8787,-87.6394,0,CT),('MKE5','Milwaukee, WI',43.034,-87.917,75,CT),('POR5','Portage, WI',43.547,-89.468,None,CT),('NLI5','New Lisbon, WI',43.88,-90.165,None,CT),('LSE5','La Crosse, WI',43.833,-91.247,None,CT),('WIN5','Winona, MN',44.044,-91.64,None,CT),('RDW5','Red Wing, MN',44.566,-92.537,None,CT),('MSP5','St. Paul, MN',44.948,-93.087,390,CT)]))
b37=19*60+15+360
PAST.append(dict(id='super-chief-1937',name='Super Chief',era='past',year=1937,src=[('3-3','Super Chief')],utc=b37,mins=2385,dwell=5,miles=2227,
 est='The 7:15 p.m. departure and 39 hour 45 minute schedule are published. Times between the ends are estimated by distance.',sub='Diesel streamliner, twice a week',
 stops=[('CHI7','Chicago Dearborn, IL',41.872,-87.629,0,CT),('KCY7','Kansas City, MO',39.085,-94.585,None,CT),('NEW7','Newton, KS',38.047,-97.345,None,CT),('DDG7','Dodge City, KS',37.752,-100.017,None,MT),('LAJ7','La Junta, CO',37.988,-103.543,None,MT),('RAT7','Raton, NM',36.9,-104.438,None,MT),('LSV7','Las Vegas, NM',35.593,-105.213,None,MT),('ABQ7','Albuquerque, NM',35.082,-106.648,None,MT),('GLP7','Gallup, NM',35.529,-108.74,None,MT),('WLO7','Winslow, AZ',35.021,-110.695,None,MT),('NDL7','Needles, CA',34.84,-114.606,None,PT),('BAR7','Barstow, CA',34.905,-117.025,None,PT),('SNB7','San Bernardino, CA',34.104,-117.31,None,PT),('LAX7','Los Angeles, CA',34.056,-118.237,2385,PT)]))
PAST.append(dict(id='national-limited-1979',name='National Limited',era='past',year=1979,src=[('3-5','Day one, 1971: Spirit of St. Louis'),('3-5','Day one, 1971: Northeast Corridor')],utc=14*60+300,mins=30*60,dwell=6,
 est='The route is documented; this timing is not a published schedule. It assumes about 44 mph overall, close to long-distance trains of the time.',sub='The last train through Columbus and Dayton',
 stops=[('NYP9','New York, NY',40.75,-73.993,0,E),('PHL9','Philadelphia, PA',39.956,-75.182,None,E),('HAR9','Harrisburg, PA',40.262,-76.878,None,E),('ALT9','Altoona, PA',40.514,-78.402,None,E),('PGH9','Pittsburgh, PA',40.444,-79.992,None,E),('CMH9','Columbus, OH',39.97,-83.0,None,E),('DAY9','Dayton, OH',39.755,-84.197,None,E),('IND9','Indianapolis, IN',39.762,-86.159,None,E),('EFG9','Effingham, IL',39.117,-88.547,None,CT),('STL9','St. Louis, MO',38.624,-90.204,None,CT),('JEF9','Jefferson City, MO',38.579,-92.17,None,CT),('KCM9','Kansas City, MO',39.085,-94.585,1800,CT)]))
PAST.append(dict(id='floridian-1979',name='The Floridian (1971 to 1979)',era='past',year=1979,src=[('3-5','Day one, 1971: South Wind'),('3-5','Day one, 1971: Silver Meteor')],utc=22*60+360,mins=2320,dwell=8,miles=1597,
 est='The 38 hour 40 minute running time is published. The departure hour and the times between the ends are estimated.',sub='Chicago to Florida by way of Nashville',
 stops=[('CHF9','Chicago, IL',41.8787,-87.6394,0,CT),('IDF9','Indianapolis, IN',39.762,-86.159,None,E),('LVL9','Louisville, KY',38.25,-85.77,None,E),('NVL9','Nashville, TN',36.157,-86.785,None,CT),('BHM9','Birmingham, AL',33.512,-86.807,None,CT),('MGM9','Montgomery, AL',32.38,-86.314,None,CT),('DHN9','Dothan, AL',31.223,-85.39,None,CT),('WAY9','Waycross, GA',31.213,-82.36,None,E),('JAX9','Jacksonville, FL',30.366,-81.725,None,E),('ORL9','Orlando, FL',28.526,-81.382,None,E),('MIA9','Miami, FL',25.85,-80.258,2320,E)]))
FUTURE=[
dict(id='california-hsr',name='California High-Speed Rail',era='next',year=2035,utc=9*60+480,mins=160,dwell=0,sub='San Francisco to Los Angeles',status='Merced to Bakersfield is under construction. The rest has no construction money, and about $4.2 billion in federal grants was pulled in 2025.',
 est='State law sets a target of 2 hours 40 minutes, nonstop. The line is schematic, not the engineered route.',
 via=dict(SFF=[(37.63,-122.41),(37.568,-122.327),(37.485,-122.235),(37.443,-122.168),(37.394,-122.08)],SJF=[(37.003,-121.567),(37.06,-121.2)],PMF=[(34.44,-118.4),(34.18,-118.36)]),
 stops=[('SFF','San Francisco, CA',37.7766,-122.395,0,PT),('SJF','San Jose, CA',37.33,-121.903,None,PT),('MDF','Madera Junction, CA',36.99,-120.10,None,PT),('FNF','Fresno, CA',36.733,-119.79,None,PT),('BFF','Bakersfield, CA',35.387,-119.02,None,PT),('PMF','Palmdale, CA',34.59,-118.119,None,PT),('LAV','Los Angeles, CA',34.056,-118.237,160,PT)]),
dict(id='brightline-west',name='Brightline West',era='next',year=2035,utc=10*60+480,mins=130,dwell=2,miles=218,sub='Las Vegas to Southern California',status='Construction has started but is stalled while the company waits on a $6 billion federal loan.',
 est='The company projects about 2 hours 10 minutes. The line is schematic; most of the real one would follow the I-15 median.',
 stops=[('LVF','Las Vegas, NV',36.06,-115.18,0,PT),('BKF','Baker, CA (passing)',35.266,-116.07,None,PT,0),('BTF','Barstow, CA (passing)',34.9,-117.02,None,PT,0),('VVF','Victor Valley, CA',34.62,-117.12,None,PT),('HSF','Hesperia, CA',34.42,-117.38,None,PT),('RCF','Rancho Cucamonga, CA',34.095,-117.56,130,PT)]),
dict(id='texas-hsr',name='Dallas to Houston High-Speed Rail',era='next',year=2035,utc=8*60+360,mins=90,dwell=2,miles=240,sub='240 miles in about 90 minutes',status='The $63.9 million federal planning grant was terminated in April 2025. Private backers say they will continue.',
 est='About 90 minutes is the developers\' target. The line is schematic.',
 stops=[('DAF','Dallas, TX',32.77,-96.805,0,CT),('BVF','Brazos Valley, TX',30.63,-96.05,None,CT),('HOF','Houston, TX',29.79,-95.45,90,CT)]),
dict(id='cascadia-hsr',name='Cascadia High-Speed Rail',era='next',year=2035,utc=9*60+480,mins=120,dwell=4,sub='Portland to Seattle to Vancouver',status='Planning. Washington State holds a $49.7 million federal grant, with a service plan due about 2028.',
 est='Planners describe about an hour for each half. The line is schematic.',
 via=dict(PDF=[(45.63,-122.68),(46.14,-122.90),(46.72,-122.95)],OLF=[(47.13,-122.5),(47.235,-122.40),(47.38,-122.23)],SEF=[(47.72,-122.29),(47.96,-122.19),(48.2,-122.2),(48.42,-122.32),(48.6,-122.35)],BGF=[(48.87,-122.6),(48.99,-122.70),(49.1,-122.78),(49.2,-122.88)]),
 stops=[('PDF','Portland, OR',45.529,-122.677,0,PT),('OLF','Olympia area, WA (passing)',47.0,-122.85,None,PT,0),('SEF','Seattle, WA',47.598,-122.33,60,PT),('BGF','Bellingham, WA (passing)',48.75,-122.47,None,PT,0),('VNF','Vancouver, BC',49.274,-123.098,120,PT)]),
dict(id='midwest-connect',name='Midwest Connect',era='next',year=2035,utc=9*60+360,mins=510,dwell=3,sub='Chicago to Pittsburgh by way of Fort Wayne and Columbus',status='In the federal Corridor ID planning program. No construction money.',
 est='No timetable exists. This ride assumes an average of about 55 mph, a normal pace for an improved conventional line. The line is schematic.',
 via=dict(CIM=[(41.78,-87.635),(41.725,-87.56),(41.66,-87.49),(41.595,-87.36),(41.532,-87.255),(41.465,-87.06),(41.41,-86.78)]),
 stops=[('CIM','Chicago, IL',41.8787,-87.6394,0,CT),('PLM','Plymouth, IN',41.343,-86.31,None,E),('FWM','Fort Wayne, IN',41.073,-85.14,None,E),('LIM','Lima, OH',40.74,-84.105,None,E),('CMM','Columbus, OH',39.97,-83.0,None,E),('NCM','Newcomerstown area, OH (passing)',40.27,-81.6,None,E,0),('PGM','Pittsburgh, PA',40.444,-79.992,510,E)]),
dict(id='three-c-d',name='3C+D Corridor',era='next',year=2035,utc=8*60+300,mins=330,dwell=3,miles=250,sub='Cleveland, Columbus, Dayton, Cincinnati',status='Step 1 of the federal Corridor ID program. Ohio turned down a $400 million federal grant for this corridor in 2010.',
 est='No final timetable exists. This ride assumes about 5 hours 30 minutes. The line is schematic.',
 stops=[('CLD','Cleveland, OH',41.506,-81.697,0,E),('CMD','Columbus, OH',39.97,-83.0,None,E),('DAD','Dayton, OH',39.755,-84.197,None,E),('CND','Cincinnati, OH',39.11,-84.537,330,E)]),
]
EXTRA=[
dict(id='brightline-b',name='Brightline',era='now',year=2026,src=[('2-0','#7d786f'),('2-0','Brightline, West Palm Beach')],utc=9*60+50+300,mins=210,dwell=2,miles=235,sub='Miami to Orlando, privately run',
 est='Brightline is not in Amtrak\'s feed. Miami, South Florida and Orlando times follow a published 9:50 a.m. example and the 3 hour 30 minute run; check Brightline for current times.',
 stops=[('MIB','Miami, FL',25.779,-80.196,0,E),('AVB','Aventura, FL',25.956,-80.147,14,E),('FLB','Fort Lauderdale, FL',26.126,-80.147,30,E),('BRB','Boca Raton, FL',26.353,-80.089,48,E),('WBB','West Palm Beach, FL',26.713,-80.055,77,E),('ORB','Orlando Airport, FL',28.414,-81.309,210,E)]),
]
