"""Stories shown along the way. Place is a stop code on the ride, or (lat, lon). Plate links a story to the atlas. Run: python3 stories.py ../data"""
import json,sys
from pyproj import Transformer
P=Transformer.from_crs('EPSG:4269','+proj=aea +lat_1=29.5 +lat_2=45.5 +lat_0=23 +lon_0=-96 +datum=NAD83 +units=m +no_defs',always_xy=True)
def ll(a,b): x,y=P.transform(b,a);return [round(x/4884.754525638644+510.054562,2),round(667.053168-y/4884.754525638644,2)]
CHI=('CHI','Everything meets in Chicago','Railroads from the East ended here and railroads to the West began here, so the city grew as the place where passengers and freight changed trains. Most cross-country trips still change here today.','1-2')
SIERRA=((39.316,-120.33),'Cut by hand','Chinese workers made up most of the Central Pacific crew. They cut tunnels through this granite with hand drills and black powder, working through winters of deep snow.','3-1')
MARIAS=((48.318,-113.35),'Marias Pass','The line crosses the Continental Divide at 5,213 feet, a low gap in the Northern Rockies. Finding it let the Great Northern avoid a much steeper route.','1-0')
CASC=((47.74,-121.07),'Seven miles in the dark','The Cascade Tunnel opened in 1929 and runs 7.8 miles, the longest railroad tunnel in the United States. It replaced a higher line that snow and avalanches kept closing.','1-11')
AIR=((41.55,-84.2),'Straight as a ruler','Between Toledo and Butler, Indiana, the old New York Central Air Line runs nearly 69 miles without a real curve. Railroads built this land for speed, then freight took it over.','1-2')
S={
'california-zephyr-a':[CHI,('BRL','Over the Mississippi','Burlington gave its name to the railroad that carried farm goods from here to Chicago. Its grid of prairie lines is why so many small Iowa and Nebraska towns sit about a wagon ride apart.','3-2'),
 ((39.9,-105.65),'Under the Divide','The Moffat Tunnel opened in 1928 and runs 6.2 miles under the Continental Divide. At about 9,200 feet, it is the highest point on Amtrak\'s map.','1-7'),
 ('GSC','River and rail','For more than 200 miles the train keeps to the Colorado River. Much of the canyon has no road beside it, so the train is the only easy way to see it.','1-7'),
 ('SLC','One train, late at night','Salt Lake City sees one train a day each way, in the dead of night. The timetable is built around the ends of the line, not the cities in the middle.','1-0'),
 ('WNN','On the 1869 trail','Across Nevada the train roughly follows the first transcontinental railroad. Try the 1869 ride to compare: that train took about two and a half days from Ogden to Sacramento, counting the change at Promontory.','3-1'),SIERRA],
'empire-builder-a':[CHI,('MKE','A faster past','In 1935 the Hiawatha steamed from Chicago to Milwaukee in 75 minutes. Today\'s trains take about 90.','3-3'),
 ('GFK','A lifeline, once a day','Across North Dakota and Montana, one train a day each way ties together towns with few other ways to travel far without a car.','1-0'),
 ('RUG','The middle of the continent','Rugby claims to be the geographic center of North America. The railroad founded towns like this along the line as it built west.','3-2'),
 ('HAV','Built to fill the land','James J. Hill\'s Great Northern reached Seattle in 1893, mostly without federal land grants. It recruited settlers to the plains so the trains would have something to haul.','3-2'),MARIAS,CASC],
'southwest-chief-a':[CHI,('KCY','Change of partners','Freight railroads own nearly all of this route. Amtrak is a guest, and it runs on track built and paid for by freight.','1-0'),
 ('DDG','Nearly a bus','In 2018 Amtrak proposed replacing trains with buses on part of the line between here and Albuquerque. Congress stepped in and the train stayed.','1-0'),
 ('RAT','Raton Pass','At 7,588 feet, the line climbs the same gap used by wagons on the Santa Fe Trail. Freight moved to a flatter route long ago, so passenger trains have this mountain nearly to themselves.','3-2'),
 ('LMY','The stop for Santa Fe','The Atchison, Topeka and Santa Fe never put Santa Fe on its main line. The hills were too steep, so passengers still get off here and finish by road.','3-2'),
 ('WLO','Hotels for the trains','La Posada opened beside the tracks in 1930, designed by Mary Colter for Fred Harvey. The railroad sold the Southwest as a destination, then carried people to it.','3-3')],
'coast-starlight-a':[('SEA','Down the coast','One train a day links Seattle, Portland, the Bay Area and Los Angeles. The full trip takes about 35 hours.','1-11'),
 ('CMO','Over the Cascades','South of Eugene the train climbs through forest and more than twenty tunnels and snow sheds to cross the Cascades.','1-11'),
 ('SAC','Where the West Coast began','The Central Pacific broke ground here in 1863 and built east to meet the Union Pacific. Merchants from this city paid for the first miles.','3-1'),
 ('SLO','Horseshoe curves to the sea','The line drops out of the hills in wide loops, then runs beside the Pacific for about 100 miles. Part of it crosses Vandenberg Space Force Base, where no public road goes.','1-9'),
 ('SBA','The busy end','South of here state money buys many more trains. The Pacific Surfliner shares this track, and the coast itself is wearing it away.','1-9')],
'lake-shore-limited-a':[('POU','The water level route','The New York Central followed the Hudson and the Erie Canal corridor to avoid the mountains. Its ads promised a smoother night: "You Can Sleep."','3-2'),
 ('SYR','Canal, then railroad, then highway','The Erie Canal, the railroad and the Thruway all use this same gap. Each new wave of money followed the last one\'s path.','3-1'),
 ('CLE','Cleveland after midnight','Four trains a day stop in Cleveland, all between about 2 and 7 in the morning. The city is midway between bigger ends, so it gets the leftover hours.','1-2'),AIR,
 ('WTI','Waterloo, Indiana','This small stop serves all of northeast Indiana. Fort Wayne, 25 miles south, lost its own trains in 1990 when Amtrak moved to this line. Trains have used this track since the 1850s.','1-2'),
 ('CHI','Journey\'s end','In 1938 the 20th Century Limited covered New York to Chicago in 16 hours. Today\'s trip takes about three and a half hours longer. Try the race to see both at once.','3-3')],
'cardinal-a':[('NYP','Three days a week','The Cardinal runs only three days a week. Miss it and the next one may be two or three days away.','1-0'),
 ('CVS','Around the mountains','Instead of a straight shot west, the train loops south through Virginia and West Virginia to reach Cincinnati and Indianapolis.','1-1'),
 ('THN','Thurmond','This was a booming coal town where the main street was the railroad track. Today only a handful of people live here, and the train still stops on request.','3-2'),
 ('CIN','A palace with one train','Cincinnati Union Terminal opened in 1933 to handle over 200 trains a day. It now sees one train each way, three days a week, in the middle of the night.','1-2')],
'sunset-limited-a':[('NOL','The oldest name on the board','The Sunset Limited has carried its name since 1894. It leaves New Orleans three days a week and used to run east to Florida, until Hurricane Katrina in 2005.','1-5'),
 ((29.76,-101.36),'The Pecos High Bridge','This steel bridge opened in 1944 and stands more than 300 feet above the river. Wartime traffic needed something stronger than the old one.','3-3'),
 ('ALP','Big country, one line','From San Antonio to El Paso is more than 600 miles. The railroad came first here, and the highway followed it.','1-6'),
 ('MRC','The stop for Phoenix','Phoenix lost its trains in 1996. Passengers for a metro area of 4.8 million people now use this stop, 27 miles from downtown.','1-8')],
'city-of-new-orleans-a':[CHI,('CDL','Once the longest railroad','When the Illinois Central finished its charter lines in 1856, its 705 miles made it the longest railroad in the world. It was also the first to get a large federal land grant.','3-1'),
 ((37.02,-89.17),'Over the Ohio','The bridge at Cairo opened in 1889 and finally let trains run from Chicago to the Gulf without a ferry.','3-2'),
 ('MKS','The line north','Hundreds of thousands of Black Southerners left the Delta on Illinois Central trains during the Great Migration. Most were headed for Chicago.','3-3'),
 ('NOL','End of the line','New Orleans gathered its scattered stations into one terminal in 1954, just as passengers were leaving for cars and planes.','3-4')],
'acela-a':[('BOS','The one that is different','This is the only long stretch where Amtrak owns most of the track. That is why it is also the only place with trains this fast and this frequent.','2-0'),
 ('PVD','Top speed','The Acela reaches its highest speeds, 150 to 160 mph, on short stretches in Rhode Island, Massachusetts and New Jersey. Old curves and bridges hold it back elsewhere.','2-0'),
 ((40.782,-73.922),'Hell Gate Bridge','Opened in 1917, this arch over the East River joined New England\'s railroads to New York and the South by one line.','3-2'),
 ('NYP','Two tubes, one chokepoint','Every train to New Jersey squeezes through two single-track tunnels opened in 1910. The Gateway project would add two more. Its federal money was frozen in October 2025 and released in February 2026.','2-0'),
 ('BAL','A tunnel from 1873','Trains still slow to a crawl under Baltimore in a tunnel opened in 1873. A replacement is under construction.','2-0')],
'crescent-a':[('NYP','Down the Piedmont','The Crescent follows the string of cities now called the Piedmont Atlantic megaregion. North Carolina pays for extra trains, and other states mostly do not.','1-3'),
 ('GRO','A state that bought the railroad','North Carolina owns the line between Raleigh and Charlotte. That ownership is a big reason it can run several trains a day.','1-3'),
 ('ATL','Six million people, one train','Atlanta began as a railroad junction called Terminus. Today the whole metro has one train a day each way, and this is it.','1-3')],
'borealis-a':[CHI,('MKE','Same road, slower train','The Borealis began in May 2024 with money from three states. It covers Chicago to St. Paul in about seven and a half hours. In 1935 a steam train did it in six and a half.','3-3'),
 ('LSE','River country','From here to St. Paul the train runs along the Upper Mississippi, on track owned by a freight railroad.','1-2')],
'cascades-b':[('PDX','Three cities, one region','Portland, Seattle and Vancouver act more and more like one economy. This is the train that ties them together today.','1-11'),
 ('TAC','Room for one more track','Freight and passenger trains share this line, so a delay to one is a delay to both. Planners want a separate high-speed track. Try the Cascadia ride to see the idea.','2-0')],
'floridian-a':[('CHI','Two trains in one','Today\'s Floridian began in November 2024, joining the Capitol Limited and the Silver Star into one very long ride.','1-0'),
 ('WTI','Waterloo, Indiana','This is the stop for Fort Wayne, 25 miles south, which lost its own trains in 1990.','1-2'),
 ('HFY','Harpers Ferry','The Baltimore and Ohio, chartered in 1827, was the first American railroad to carry the public. It reached this gap in the 1830s, racing a canal for the trade of the Ohio Valley.','3-1'),
 ('SAV','The long way around','The first Floridian ran by way of Nashville and Birmingham until 1979. Those cities have lost that link, and this train goes through Washington instead.','3-5')],
'brightline-b':[('MIB','A railroad built on real estate','Brightline is privately owned. Its backers expected land and buildings around the stations to earn money along with the tickets.','3-6'),
 ('WBB','Newest track in the country','The line from here to Orlando opened in 2023. Trains reach 125 mph on the stretch from Cocoa to the airport.','2-0'),
 ('ORB','Paying for it','The train company keeps running while its parent companies go through bankruptcy court. A reorganization plan was filed in December 2026.','2-0')],
'overland-1869':[('OMA9','No bridge yet','There was no railroad bridge over the Missouri until 1872. Passengers from the East crossed by ferry, and the new railroad to the Pacific began on this bank.','3-1'),
 ('NPL9','Whose land','The line ran through the homelands of the Pawnee, Cheyenne, Lakota, Shoshone and others. The government granted the railroads millions of acres that Native nations had not given up freely.','3-1'),
 ('CYS9','A town made by the track','Cheyenne did not exist until the Union Pacific laid it out in 1867. Land sales and freight rates followed wherever the company chose to stop.','3-1'),
 ('SHR9','The top of the line','Sherman Summit stood at more than 8,200 feet, the highest point on the route.','3-1'),
 ('PRO9','Where the rails met','On May 10, 1869, the two companies joined their track here. For the first months, passengers had to change trains at this windy summit and wait. This timetable gives them most of a day.','3-1'),SIERRA,
 ('SAC9','Four days and 23 hours','That is this timetable\'s time from Omaha. Before the railroad, the same trip took months by wagon.','3-1')],
'century-1938':[('GCT8','The red carpet','Passengers walked to this train on a red carpet at Grand Central. Industrial designer Henry Dreyfuss styled the 1938 train from the locomotive down to the matchbooks.','3-3'),
 ('HRM8','From electric to steam','Smoke was banned in the city, so electric engines pulled the train to Harmon. There a streamlined Hudson steam locomotive took over.','3-3'),
 ('SYR8','A drink at full speed','To save time, the locomotive lowered a scoop and picked up water from long troughs between the rails without stopping.','3-3'),
 ('CLE8','Past the sleeping cities','Most passengers slept through upstate New York and Ohio. The train was sold to people paying for a night\'s sleep between New York and Chicago business days.','3-3'),
 ('WTL8','Through Waterloo without stopping','The Century ran past small Indiana towns before dawn. Local trains served them then. Today the long-distance trains stop here and the locals are gone.','3-3'),
 ('CHI8','960 miles in 960 minutes','That was the boast. No train has matched it on this route since the last ones ran.','3-3')],
'hiawatha-1935':[('CHI5','Steam built for speed','The Milwaukee Road ordered new locomotives made to cruise at 100 mph, to win back riders from cars and rival railroads in the middle of the Depression.','3-3'),
 ('MKE5','75 minutes','That was the time from Chicago, and the scheduled train today takes about 90.','3-3'),
 ('POR5','Three railroads, one prize','Three companies raced for this traffic, each promising about six and a half hours to St. Paul. Competition, not public money, paid for the speed.','3-3'),
 ('MSP5','What was lost','The last Milwaukee Road Hiawathas on this route ended by 1971. No scheduled train has matched this time since.','3-4')],
'super-chief-1937':[('CHI7','Extra fare','This was an all-sleeper train with an extra charge, twice a week, for people who could afford to skip a night. Its passenger lists made the newspapers.','3-3'),
 ('KCY7','Diesel arrives','Steam engines needed fuel, water and changing along the way. Diesels could run straight through, which cut more than half a day from the trip.','3-3'),
 ('RAT7','The hard climb','Even the best train slowed for Raton Pass. The Southwest Chief still uses this line, and it still slows down.','3-3'),
 ('GLP7','Selling the Southwest','The Santa Fe decorated its trains with borrowed Navajo and Pueblo designs. The railroad sold Native culture to tourists, usually without Native people sharing in the profits.','3-3'),
 ('LAX7','Under 40 hours','39 hours 45 minutes. Today\'s train takes about 44.','3-3')],
'national-limited-1979':[('NYP9','The last year','In October 1979 budget cuts ended this train along with five other long-distance routes.','3-5'),
 ('ALT9','Horseshoe Curve','Just west of Altoona the line bends back on itself to climb the Alleghenies. It opened in 1854 and still carries one Amtrak route.','3-1'),
 ('CMH9','Columbus, Ohio','This is one of the largest metro areas in the country with no passenger train. About 2.1 million people live here, and the last train left in 1979.','1-2'),
 ('DAY9','Dayton','Dayton lost its last train the same day. Some of the track to the west has since been torn up, so bringing the train back would mean rebuilding part of the line.','1-2'),
 ('IND9','Hub no more','Indianapolis opened one of the first union stations in the country in the 1850s. It now has one train each way, three days a week.','1-2')],
'floridian-1979':[('CHF9','Two nights to Florida','Bad track in Indiana slowed this train so much that Amtrak rewrote its schedule more than once. Late trains drove riders away, and lost riders became the case for ending it.','3-5'),
 ('LVL9','Louisville','A metro area of 1.3 million people has had no regular train since 2003. In 1979 this was its link to Chicago and the Gulf South.','1-2'),
 ('NVL9','Nashville','Union Station opened in 1900. The trains left in 1979, and the building is now a hotel.','3-5'),
 ('MGM9','A hole in the map','When this train ended, no direct line was left between Chicago and the Gulf South through Kentucky and Tennessee. That gap is still open.','3-5')],
'california-hsr':[('SFF','A line drawn on a map','This ride follows straight lines between cities. The full route has been approved in pieces, but only part has money to build.','2-0'),
 ('FNF','What is really being built','Viaducts and bridges are going up in the Central Valley, between Merced and Bakersfield. It is the only true high-speed line under construction with trains planned above 200 mph.','2-0'),
 ('BFF','Mountains ahead','North of Los Angeles the line would need many miles of tunnel through active fault zones. This is the most expensive part, and nobody has paid for it yet.','2-0')],
'brightline-west':[('LVF','No train to Las Vegas','Amtrak stopped serving Las Vegas in 1997. This private company wants to bring trains back, mostly down the middle of Interstate 15.','1-9'),
 ('BTF','Waiting on a loan','The company holds a $3 billion federal grant and is waiting on a $6 billion federal loan. Bondholders have extended its deadline to January 12, 2027.','2-0'),
 ('RCF','Not quite Los Angeles','The line would end in Rancho Cucamonga. Riders would change to a commuter train for downtown Los Angeles.','2-0')],
'texas-hsr':[('DAF','No direct train today','Dallas and Houston are about 240 miles apart with no direct passenger train between them. Most people drive or fly.','1-6'),
 ('BVF','Land and politics','The plan calls for Japanese bullet train technology on its own track. Buying the land across rural counties has been the hardest fight.','2-0')],
'cascadia-hsr':[('PDF','An hour apart','Planners describe Portland to Seattle in about an hour. Today\'s train takes about three and a half.','2-0'),
 ('SEF','Still a study','No route has been chosen and no construction is funded. The next milestone is a service plan due around 2028.','2-0')],
'midwest-connect':[('CIM','The old Pennsylvania main line','Broadway Limited trains once ran this way through Fort Wayne. Amtrak moved them off this line in 1990.','3-3'),
 ('FWM','Fort Wayne','The largest city in northeast Indiana has had no passenger train since 1990. Riders now drive 25 miles north to Waterloo.','1-2'),
 ('CMM','Columbus','A train here would end a gap that began in 1979. The plan is still in early federal planning, with no construction money.','2-0')],
'three-c-d':[('CLD','Money sent back','In 2010 Ohio won $400 million in federal money for this corridor. A new governor turned it down, and the money went to other states.','3-6'),
 ('CMD','The missing middle','Columbus and Dayton have had no train since 1979. Cleveland and Cincinnati have theirs only in the middle of the night.','1-2'),
 ('CND','Trying again','The corridor is back in federal planning at step 1. That pays for a study, not for trains.','2-0')],
}
YEARS=[
[1830,1869,'Merchant Build-Out','Port merchants and land speculators pushed rails inland to pull farm trade toward their harbors. Federal land grants then turned the ground beside the track into money.','3-1'],
[1870,1916,'The Corporate Network at Its Peak','Railroads were the biggest place to park money in the country. They overbuilt, crashed, and merged into giant systems. Route miles peaked in 1916.','3-2'],
[1917,1945,'Regulation, Depression, and War','Cars and buses took the short trips. The Depression stopped new building. World War II filled the trains one last time.','3-3'],
[1946,1970,'The Highway Age Hollowing','Public money moved to highways, suburbs and airports, and private money followed. The track stayed, but the passenger trains thinned out.','3-4'],
[1971,2008,'Amtrak and Restructuring','Washington took over the passenger trains the railroads no longer wanted. The blue lines are the map Amtrak kept. Orange lines were on the 1971 map and did not last.','3-5'],
[2009,2026,'Reinvestment and Contest','Money came back in bursts, tied to elections. Some states built, some sent grants back, and private companies tried where station real estate could pay.','3-6'],
[2027,2035,'Proposed','These green lines are plans, not promises. A few have shovels in the ground. Most have a study and no construction money.','2-0']]
RACES=[
dict(title='New York to Chicago',note='The 1938 train ran almost without stopping. Today\'s stops at 18 places in between.',runs=[['century-1938',None,None],['lake-shore-limited-a',None,None]]),
dict(title='Chicago to Los Angeles',note='The same line over the same mountains, 89 years apart.',runs=[['super-chief-1937',None,None],['southwest-chief-a',None,None]]),
dict(title='Chicago to St. Paul',note='Steam in 1935 against two diesel trains today.',runs=[['hiawatha-1935',None,None],['borealis-a',None,None],['empire-builder-a','CHI','MSP']]),
dict(title='Bay Area to Los Angeles',note='Today\'s one through train against the plan. The high-speed time is a legal target, not a schedule.',runs=[['california-hsr',None,None],['coast-starlight-a','OKJ','LAX']]),
dict(title='Portland to Seattle',note='The train you can ride against the one being studied.',runs=[['cascadia-hsr','PDF','SEF'],['cascades-b','PDX','SEA']]),
dict(title='Chicago to Miami',note='Two trains with one name. The 1979 train went by way of Nashville. Today\'s goes through Washington.',runs=[['floridian-1979',None,None],['floridian-a',None,None]])]
FEATURED=dict(past=['century-1938','overland-1869','hiawatha-1935','super-chief-1937','national-limited-1979','floridian-1979'],now=['california-zephyr-a','empire-builder-a','southwest-chief-a','coast-starlight-a','lake-shore-limited-a','city-of-new-orleans-a','sunset-limited-a','acela-a','cardinal-a','crescent-a','borealis-a','cascades-b','floridian-a','brightline-b'],next=['california-hsr','brightline-west','cascadia-hsr','texas-hsr','midwest-connect','three-c-d'])
out={}
for k,v in S.items():
    r=json.load(open(f'{sys.argv[1]}/rides/{k}.json'));codes={s[0]:s[1] for s in r['st']};o=[]
    import numpy as np
    q=np.array(r['pts']).reshape(-1,2)/100;c=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
    e=np.arange(0,c[-1],.25);q=np.c_[np.interp(e,c,q[:,0]),np.interp(e,c,q[:,1])];c=e
    for w,t,x,p in v:
        if isinstance(w,str):s=codes[w]
        else:
            a=np.array(ll(*w));d=np.hypot(*(q-a).T);i=int(d.argmin());s=float(c[i]);assert d.min()<4,(k,t,d.min())
        o.append([round(s,2),t,x,p])
    o.sort(key=lambda e:e[0]);out[k]=o
txt=json.dumps(dict(stories=out,years=YEARS,races=RACES,featured=FEATURED),ensure_ascii=False,separators=(',',':'))
bad=[w for w in ('—','–','dossier','fickle','coevolve') if w in txt.lower()];assert not bad,bad
open(f'{sys.argv[1]}/stories.json','w').write(txt);print(sum(map(len,out.values())),'stories on',len(out),'rides')
