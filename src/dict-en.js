/*
 * dict-en.js — a lightweight list of common English words (lowercase).
 *
 * Used two ways:
 *  1. To PROTECT real English: a Latin word found here is never turned into Hangul
 *     (e.g. "go" would otherwise become 해, "did" -> 양, "girl" -> 햐기).
 *  2. To CONFIRM Korean -> English: keys like "the" (typed as 솓) are accepted when found here.
 *
 * Regenerate or extend with:  npm run build -- path/to/wordlist.txt
 */
(function (root) {
  "use strict";
  const WORDS = `
a able about above abroad absence absolute absolutely absorb abuse academic accept access accident
accompany according account accurate accuse achieve acid acquire across act action active activity actor
actual actually ad adapt add addition additional address adequate adjust admire admit adopt adult advance
advanced advantage adventure advertise advice advise adviser affair affect afford afraid after afternoon
afterwards again against age aged agency agenda agent ago agree agreement ahead aid aim air aircraft airline
airport alarm album alcohol alike alive all allow almost alone along already alright also alter alternative
although always am amazing among amount an analyse analysis ancient and anger angle angry animal announce
annual another answer anxiety anxious any anybody anymore anyone anything anyway anywhere apart apartment
apparent apparently appeal appear appearance apple application apply appoint approach appropriate approve
april area argue argument arise arm army around arrange arrangement arrest arrival arrive art article artist
as ash aside ask asleep aspect assess asset assign assist assistant associate assume attach attack attempt
attend attention attitude attract attractive audience august aunt author authority auto available average
avoid awake award aware away awesome awful baby back background backward bad badly bag bake balance ball
ban band bank bar barely base basic basically basis basket bath bathroom battery battle bay be beach bean
bear beat beautiful beauty because become bed bedroom beef beer before begin beginning behave behavior
behaviour behind being belief believe bell belong below belt bench bend beneath benefit beside best bet
better between beyond bicycle bid big bike bill billion bin bird birth birthday bit bite bitter black blade
blame blank blind block blog blood blow blue board boat body boil bold bomb bond bone bonus book boom boot
border bored boring born borrow boss both bother bottle bottom bound bowl box boy brain branch brand brave
bread break breakfast breath breathe brick bridge brief bright brilliant bring broad broadcast broken brother
brown brush budget bug build building bunch burden burn burst bus business busy but butter button buy buyer
by bye cabinet cable cake calculate call calm camera camp campaign can cancel cancer candidate candle candy
cap capable capacity capital captain car card care career careful carefully carry case cash cast cat catch
category cause ceiling celebrate cell cent center central centre century ceremony certain certainly chain
chair chairman challenge champion chance change channel chapter character charge charity chart chase cheap
check cheek cheer cheese chef chemical chest chicken chief child childhood chip chocolate choice choose
chosen church cigarette cinema circle citizen city civil claim class classic clean clear clearly clerk
clever click client climate climb clinic clock close closed closely cloth clothes cloud club clue coach coal
coast coat code coffee coin cold collapse colleague collect collection college colour color column combine
come comedy comfort comfortable command comment commercial commission commit committee common communicate
community company compare comparison compete competition complain complaint complete completely complex
component computer concentrate concept concern concert conclude conclusion condition conduct conference
confidence confident confirm conflict confuse confused connect connection conscious consider consist
constant construct contact contain content contest context continue contract contrast contribute control
convenient conversation convert convince cook cookie cool cop cope copy core corner correct cost cottage
cotton could council count counter country county couple courage course court cousin cover cow crack craft
crash crazy cream create creative credit crew crime criminal crisis criticism crop cross crowd crucial cry
cultural culture cup cure curious current currently curtain curve custom customer cut cute cycle dad daily
damage dance danger dangerous dare dark data database date daughter day dead deal dear death debate debt
decade december decent decide decision deck declare decline deep deeply defeat defence defense define
definitely degree delay delete deliver delivery demand democracy demonstrate deny department depend deposit
depth describe description desert design designer desire desk despite destroy detail detailed detect
determine develop development device devil diary dictionary did die diet differ difference different
difficult difficulty dig digital dimension dinner direct direction directly director dirt dirty disagree
disappear disaster discipline discount discover discovery discuss discussion disease dish disk display
distance distinct district divide division do doctor document does dog doll dollar domestic don done door
dot double doubt down download dozen draft drag drama draw drawer drawing dream dress drink drive driver
drop drug dry due dull during dust duty each eager ear early earn earth ease easily east eastern easy eat
economic economy edge edit edition editor educate education effect effective efficient effort egg eight
either elderly elect election electric electricity electronic element elephant else elsewhere email embrace
emerge emergency emotion emotional emphasis employ employee employer employment empty enable encounter
encourage end enemy energy engage engine engineer enjoy enormous enough ensure enter entertain entire
entirely entrance entry environment episode equal equally equipment era error escape especially essay
essential establish estate estimate etc even evening event eventually ever every everybody everyone
everything everywhere evidence evil exact exactly exam examine example excellent except exchange excited
exciting excuse executive exercise exhibition exist existence exit expand expect expectation expense
expensive experience experiment expert explain explanation explore export expose express expression extend
extent extra extreme extremely eye face facility fact factor factory fail failure fair fairly faith fall
false familiar family famous fan fancy fantastic far farm farmer fashion fast fat father fault favor favour
favorite fear feature february fee feed feel feeling fellow female fence festival few field fight figure
file fill film final finally finance financial find fine finger finish fire firm first fish fit five fix
flag flat flight float floor flow flower fly focus fold folk follow following food fool foot football for
force foreign forest forever forget forgive fork form formal former fortune forward found foundation four
frame free freedom freeze frequent fresh friday fridge friend friendly from front fruit fuel full fully fun
function fund funny fur furniture further future gain game gap garage garden gas gate gather general
generally generate generation gentle gentleman genuine get giant gift girl girlfriend give glad glass
global go goal god gold golden golf gone good goodbye goods got govern government grab grade gradually
grand grandfather grandmother grant grass grateful great green grey gray grocery ground group grow growth
guarantee guard guess guest guide guilty guitar gun guy gym habit hair half hall hand handle hang happen
happy hard hardly harm hat hate have he head health healthy hear heart heat heaven heavy height hell hello
help helpful her here hero herself hey hi hide high highlight highly hill him himself hire his historic
history hit hobby hold hole holiday hollow home homework honest honey hope horrible horror horse hospital
host hot hotel hour house household housing how however huge human humor hundred hungry hunt hurry hurt
husband ice idea ideal identify identity if ignore ill illegal illness image imagine immediate immediately
impact import importance important impose impossible impress impression improve in inch incident include
including income increase increasingly indeed independent index indicate individual industry inform
information initial injury inner innocent input inside insist install instance instead institution
instruction instrument insurance intend intention interest interested interesting internal international
internet interview into introduce introduction invest investigate investment invite involve iron is island
issue it item its itself jacket january job join joint joke journal journey joy judge juice july jump june
junior just justice keen keep key kick kid kill kind king kiss kitchen knee knife knock know knowledge lab
label labour lack lady lake land landscape language large largely last late later laugh launch law lawyer
lay layer lazy lead leader leadership leaf league lean learn least leather leave lecture left leg legal
lemon lend length less lesson let letter level library license lid lie life lift light like likely limit
line link lion lip list listen literature little live living load loan local location lock log logic long
look loose lord lose loss lost lot loud love lovely lover low luck lucky lunch machine mad magazine magic
mail main mainly maintain major majority make male mall man manage management manager manner many map march
mark market marriage married marry mass master match mate material math matter maximum may maybe me meal
mean meaning means meanwhile measure meat media medical medicine medium meet meeting member memory mental
mention menu mere merely mess message metal method middle midnight might mild mile military milk mind mine
minister minor minute mirror miss mission mistake mix mobile model modern mom moment monday money monitor
month mood moon moral more morning most mostly mother motor mountain mouse mouth move movement movie mr mrs
ms much mud murder muscle museum music musical must my myself mystery nail name narrow nation national
native natural nature near nearby nearly neat necessary neck need negative neighbor neighbour neither nerve
nervous net network never nevertheless new news newspaper next nice night nine no nobody nod noise none
nor normal normally north northern nose not note nothing notice novel november now nowhere number nurse nut
object obtain obvious obviously occasion occur ocean october odd of off offer office officer official often
oh oil ok okay old once one online only onto open opening operate operation opinion opportunity oppose
opposite option or orange order ordinary organize organization origin original other otherwise ought our
ours ourselves out outcome outside oven over overall own owner pace pack package page pain paint painting
pair palace pale pan panel paper parent park part partly partner party pass passenger passion past path
patient pattern pause pay payment peace peak pen pencil people pepper per perfect perfectly perform
performance perhaps period permanent permission permit person personal personally phase phone photo
photograph phrase physical piano pick picture pie piece pig pile pill pilot pin pink pipe pitch pity place
plain plan plane planet plant plastic plate platform play player pleasant please pleasure plenty plot plus
pocket poem poet point police policy polite political politics pool poor pop popular population port
position positive possess possibility possible possibly post pot potato potential pound pour poverty power
powerful practical practice praise pray prefer pregnant prepare presence present president press pressure
pretty prevent previous price pride priest primary prime prince princess principle print prior priority
prison private prize probably problem procedure process produce product production profession professional
professor profile profit program programme progress project promise promote proof proper properly property
proposal propose protect protection protest proud prove provide public publish pull punch pupil purchase
pure purple purpose push put quality quantity quarter queen question quick quickly quiet quietly quit quite
quote race radio rail rain raise range rank rapid rare rarely rate rather raw reach react reaction read
reader ready real reality realize really reason reasonable recall receive recent recently recipe recognize
recommend record recover red reduce refer reference reflect reform refuse regard region regular reject
relate relation relationship relative relatively relax release relevant relief religion religious rely
remain remark remember remind remote remove rent repair repeat replace reply report represent request
require rescue research reserve resident resist resolve resort resource respect respond response
responsible rest restaurant result retain retire return reveal revenue review revolution reward rice rich
rid ride right ring rise risk river road rob rock role roll romantic roof room root rope rose rough round
route routine row royal rub rubbish rude rule run rural rush sad safe safety sail salad salary sale salt
same sample sand satisfy saturday sauce save say scale scene schedule scheme school science scientist score
screen script sea search season seat second secret secretary section sector secure security see seed seek
seem select self sell send senior sense sensitive sentence separate september series serious seriously
servant serve service session set settle seven several severe sex shade shadow shake shall shame shape
share sharp she sheep sheet shelf shell shift shine ship shirt shock shoe shoot shop shopping short shot
should shoulder shout show shower shut shy sick side sight sign signal significant silence silent silly
silver similar simple simply since sing singer single sink sir sister sit site situation six size skill
skin skirt sky sleep slice slide slight slightly slip slow slowly small smart smell smile smoke smooth snack
snake snow so social society sock soft software soil soldier solid solution solve some somebody somehow
someone something sometimes somewhat somewhere son song soon sorry sort soul sound soup source south
southern space spare speak speaker special species specific speech speed spell spend spirit split sport
spot spread spring square staff stage stair stand standard star start state statement station status stay
steady steal steel step stick still stock stomach stone stop store storm story straight strange stranger
strategy stream street strength stress stretch strike string strong structure struggle student studio
study stuff stupid style subject submit succeed success successful such sudden suddenly suffer sugar
suggest suggestion suit suitable summer sun sunday super supply support suppose sure surely surface
surprise surprised surround survey survive suspect sweet swim switch symbol system table tail take tale
talent talk tall tank tap target task taste tax taxi tea teach teacher team tear technical technique
technology teen teenager telephone television tell temperature temporary ten tend tennis tent term
terrible test text than thank thanks that the theatre theater their them theme themselves then theory
there therefore these they thick thin thing think third this those though thought thousand threat threaten
three throat through throughout throw thursday thus ticket tidy tie tight till time tiny tip tired title
to today toe together toilet tomato tomorrow tone tongue tonight too tool tooth top topic total totally
touch tough tour tourist toward towards towel tower town toy track trade tradition traditional traffic
train training transfer transform translate transport travel treat treatment tree trend trial trick trip
trouble truck true truly trust truth try tuesday tune turn tv twice twin twist two type typical ugly
umbrella unable uncle under understand unfortunately uniform union unique unit universe university unless
unlike until unusual up update upon upper upset urban urge us use used useful user usual usually vacation
valley valuable value van variety various vary vast vegetable vehicle version very via victim victory
video view village violence virtual virus visible vision visit visitor visual vital voice volume vote wage
wait wake walk wall wallet want war warm warn wash waste watch water wave way we weak wealth weapon wear
weather web website wedding wednesday week weekend weight weird welcome well west western wet what
whatever wheel when whenever where whereas wherever whether which while white who whole whom whose why
wide widely wife wild will win wind window wine wing winner winter wire wise wish with within without
witness woman wonder wonderful wood wooden word work worker world worried worry worse worst worth would
wound wow wrap write writer writing wrong yard yeah year yell yellow yes yesterday yet you young your
yours yourself youth zero zone
am are was were been has had having does doing did done goes went gone gets got getting made makes making
took taken takes said says saw seen sees came comes knew known knows thought gave given gives found finds
told tells left feels felt kept keeps began begun runs ran wrote written writes brought buys bought
cats dogs things days years ways times people men women children kids friends words ideas likes loves
wants needs works plays calls asks tries uses helps shows turns moves lives looks seems means
wifi app apps ok im ive id dont cant wont isnt didnt doesnt youre thats whats lol omg btw thx pls plz
iphone android google youtube facebook twitter instagram amazon netflix github linux windows
mac pc usb url html css api pdf jpg png gif faq ceo hr ai ml ui ux
`;
  const set = new Set(WORDS.split(/\s+/).filter(Boolean));
  if (typeof module === "object" && module.exports) module.exports = set;
  else root.HanYoungDictEn = set;
})(typeof globalThis !== "undefined" ? globalThis : this);
