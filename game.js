'use strict';
/* ============================================================
   ドリームペナント3D 〜一生野球〜  (おちゃ自作)
   3D野球 + シーズン + 育成 + スカウト + 球場拡張 を一生ループするゲーム
   素材: Three.js(MITライブラリ) / フォント M PLUS Rounded系(同梱)
   3Dモデル・ロジック・UIは全て自作（プリミティブで選手と球場を構築）
   ============================================================ */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const rf=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const fmt=n=>(typeof n==='number'&&isFinite(n))?Math.floor(n).toLocaleString('ja-JP'):'0'; // IMP38-8: fmt 自体にも有限ガードを付ける（NaN/Infinity が HUD にそのまま出ないように）
const esc=t=>String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); // innerHTML へ入れる名前・ニュース等のエスケープ（復元セーブ経由で引用符や < が混ざっても属性脱出・崩壊しないように）
const STAT_JP={meet:'ミート',pow:'パワー',run:'走力',def:'守備',vel:'球速',ctl:'制球',brk:'変化',sta:'体力'}; // 能力キーの日本語名（結果表示で英語キーを出さない）
function todayKey(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}

/* ---------- 名前生成（自作リスト） ---------- */
const SURNAMES=['佐藤','鈴木','高橋','田中','伊藤','渡辺','山本','中村','小林','加藤','吉田','山田','佐々木','山口','松本','井上','木村','林','清水','森','池田','橋本','阿部','石川','山崎','中島','前田','藤田','後藤','岡田','村上','長谷川','近藤','坂本','遠藤','青木','藤井','福田','太田','三浦','藤原'];
const FIRSTNAMES=['翔太','蓮','大和','悠真','颯太','樹','陽翔','陸','湊','蒼','大谷翔平風','健太','拓海','龍之介','一郎','誠','剛','翼','駿','海翔','颯','悠人','結翔','朝陽','律','碧','岳','豪','仁','翔','圭太','直樹','雄大','智也','亮','慶','宗','虎太郎','獅子丸'];
const CPU_TEAMS=[
 {name:'読売ジャイアンツ',short:'巨人',color:0xe8641c,base:7,realTeam:'巨人'},
 {name:'阪神タイガース',short:'阪神',color:0xc9a800,base:7,realTeam:'阪神'},
 {name:'福岡ソフトバンクホークス',short:'SB',color:0xd9a400,base:8,realTeam:'ソフトバンク'},
 {name:'横浜DeNAベイスターズ',short:'DeNA',color:0x009ad6,base:6,realTeam:'DeNA'},
 {name:'広島東洋カープ',short:'広島',color:0xe60012,base:6,realTeam:'広島'},
];
const RIVAL_CANDS=['戸郷翔征','山﨑伊織','村上頌樹','才木浩人','東克樹','森下暢仁','床田寛樹','有原航平','モイネロ','山本由伸']; // IMP42-5: 宿敵候補は対戦5球団（巨人/阪神/DeNA/広島/ソフトバンク）の先発ローテーションに実在する投手＋JS専用の山本だけにする（従来は今井・宮城・高橋・伊藤がどのフェーズでも登板せず、5/7の年で宿敵ボーナスが構造的に不発だった）
const WORLD_TEAM={name:'MLB選抜 ワールドスターズ',short:'MLB',color:0x1b2a6b,base:9,realTeam:'MLB'};
/* ============================================================
   実在選手データ（氏名・球団・能力値は公知の事実情報ベースの目安）
   顔写真は著作権・肖像権のため使用せず、顔は全て自作の生成アートで表現する
   形式: 名前|球団|守備|B(打者)/P(投手)|能力4つ(打者:ミート,パワー,走,守 / 投手:球速,制球,変化,体力)
   ============================================================ */
const REAL_RAW=`
岡本和真|巨人|一塁|B|78,92,55,70
吉川尚輝|巨人|二塁|B|82,62,78,88
坂本勇人|巨人|遊撃|B|76,74,50,80
門脇誠|巨人|遊撃|B|72,55,82,85
丸佳浩|巨人|右翼|B|74,76,58,66
戸郷翔征|巨人|投手|P|88,80,78,85
山﨑伊織|巨人|投手|P|84,86,74,82
マルティネス|巨人|投手|P|96,84,72,40
近本光司|阪神|中堅|B|84,58,92,84
中野拓夢|阪神|二塁|B|80,52,84,82
佐藤輝明|阪神|右翼|B|68,95,60,62
大山悠輔|阪神|一塁|B|74,86,45,72
森下翔太|阪神|左翼|B|76,84,62,64
村上頌樹|阪神|投手|P|86,90,80,86
才木浩人|阪神|投手|P|92,78,82,84
岩崎優|阪神|投手|P|88,82,70,38
牧秀悟|DeNA|二塁|B|80,88,52,74
宮﨑敏郎|DeNA|三塁|B|84,72,38,78
佐野恵太|DeNA|一塁|B|78,70,55,60
桑原将志|DeNA|中堅|B|74,64,76,80
筒香嘉智|DeNA|左翼|B|66,88,40,55
東克樹|DeNA|投手|P|86,88,76,88
ジャクソン|DeNA|投手|P|90,74,80,80
伊勢大夢|DeNA|投手|P|90,76,72,40
小園海斗|広島|遊撃|B|82,60,74,80
菊池涼介|広島|二塁|B|76,55,66,95
坂倉将吾|広島|捕手|B|78,78,42,70
秋山翔吾|広島|中堅|B|78,66,60,78
末包昇大|広島|右翼|B|62,90,48,50
森下暢仁|広島|投手|P|88,84,78,86
床田寛樹|広島|投手|P|85,86,72,86
栗林良吏|広島|投手|P|92,80,78,38
村上宗隆|ヤクルト|三塁|B|72,97,55,58
山田哲人|ヤクルト|二塁|B|76,80,78,72
長岡秀樹|ヤクルト|遊撃|B|80,58,72,84
オスナ|ヤクルト|一塁|B|74,84,50,66
サンタナ|ヤクルト|左翼|B|78,82,48,55
吉村貢司郎|ヤクルト|投手|P|86,78,74,82
高橋奎二|ヤクルト|投手|P|88,72,76,80
田口麗斗|ヤクルト|投手|P|84,80,70,40
岡林勇希|中日|中堅|B|80,50,90,84
細川成也|中日|右翼|B|70,90,55,58
石川昂弥|中日|三塁|B|66,84,42,64
村松開人|中日|遊撃|B|74,52,80,80
カリステ|中日|三塁|B|72,74,66,70
高橋宏斗|中日|投手|P|95,82,84,88
柳裕也|中日|投手|P|84,84,78,84
松葉貴大|中日|投手|P|82,88,70,82
近藤健介|ソフトバンク|左翼|B|88,84,50,66
柳田悠岐|ソフトバンク|右翼|B|84,92,66,62
山川穂高|ソフトバンク|一塁|B|64,96,38,50
周東佑京|ソフトバンク|中堅|B|72,42,99,78
栗原陵矢|ソフトバンク|三塁|B|76,78,55,70
有原航平|ソフトバンク|投手|P|88,84,74,88
モイネロ|ソフトバンク|投手|P|93,78,86,84
オスナ|ソフトバンク|投手|P|97,82,74,38
清宮幸太郎|日本ハム|一塁|B|68,90,45,52
万波中正|日本ハム|右翼|B|66,93,68,72
水谷瞬|日本ハム|左翼|B|78,72,84,70
郡司裕也|日本ハム|捕手|B|76,72,50,72
レイエス|日本ハム|DH|B|70,92,40,48
伊藤大海|日本ハム|投手|P|90,82,84,88
山﨑福也|日本ハム|投手|P|84,86,74,84
達孝太|日本ハム|投手|P|90,74,78,82
佐藤都志也|ロッテ|捕手|B|78,74,48,74
ポランコ|ロッテ|左翼|B|62,94,36,45
ソト|ロッテ|一塁|B|72,88,38,58
藤岡裕大|ロッテ|遊撃|B|74,55,74,82
中村奨吾|ロッテ|二塁|B|72,66,70,74
小島和哉|ロッテ|投手|P|85,84,74,86
種市篤暉|ロッテ|投手|P|92,74,82,82
益田直也|ロッテ|投手|P|88,80,72,38
浅村栄斗|楽天|二塁|B|76,86,48,64
辰己涼介|楽天|中堅|B|78,62,88,86
小深田大翔|楽天|遊撃|B|76,50,86,80
島内宏明|楽天|左翼|B|78,74,42,60
フランコ|楽天|三塁|B|64,88,40,50
早川隆久|楽天|投手|P|88,82,78,86
藤井聖|楽天|投手|P|86,80,74,82
則本昂大|楽天|投手|P|90,76,80,60
源田壮亮|西武|遊撃|B|78,52,86,90
外崎修汰|西武|二塁|B|72,72,64,74
西川愛也|西武|中堅|B|76,60,88,76
佐藤龍世|西武|三塁|B|68,80,48,60
セデーニョ|西武|一塁|B|62,90,36,48
今井達也|西武|投手|P|96,76,86,90
隅田知一郎|西武|投手|P|90,82,80,86
平良海馬|西武|投手|P|94,78,80,50
森友哉|オリックス|捕手|B|80,84,44,72
紅林弘太郎|オリックス|遊撃|B|74,72,52,84
宗佑磨|オリックス|三塁|B|74,70,72,84
西野真弘|オリックス|二塁|B|76,58,70,76
来田涼斗|オリックス|中堅|B|72,66,80,72
宮城大弥|オリックス|投手|P|90,86,82,86
山下舜平大|オリックス|投手|P|96,70,80,84
曽谷龍平|オリックス|投手|P|88,78,76,84
大谷翔平|ドジャース|DH|B|90,99,90,55
山本由伸|ドジャース|投手|P|97,90,90,90
佐々木朗希|ドジャース|投手|P|99,72,84,70
今永昇太|カブス|投手|P|89,86,86,86
千賀滉大|メッツ|投手|P|93,76,95,82
菅野智之|オリオールズ|投手|P|86,90,80,84
鈴木誠也|カブス|右翼|B|82,86,62,64
吉田正尚|レッドソックス|左翼|B|84,74,48,55
ヌートバー|カージナルス|中堅|B|78,76,74,72
ジャッジ|ヤンキース|右翼|B|84,99,58,70
ソト|メッツ|右翼|B|88,95,55,60
アクーニャJr.|ブレーブス|右翼|B|86,92,97,78
ベッツ|ドジャース|遊撃|B|86,84,90,90
フリーマン|ドジャース|一塁|B|88,86,45,74
ハーパー|フィリーズ|一塁|B|84,94,58,62
タティスJr.|パドレス|右翼|B|82,90,92,84
ゲレーロJr.|ブルージェイズ|一塁|B|86,94,42,58
トラウト|エンゼルス|中堅|B|84,93,78,72
スキーンズ|パイレーツ|投手|P|99,84,90,90
ウィットJr.|ロイヤルズ|遊撃|B|86,88,98,90
ヘンダーソン|オリオールズ|遊撃|B|82,90,84,86
スクーバル|タイガース|投手|P|96,88,88,90
ラッチマン|オリオールズ|捕手|B|80,78,44,84
フリオ・ロドリゲス|マリナーズ|中堅|B|80,86,90,82
金河成|レイズ|遊撃|B|76,68,82,90
李政厚|ジャイアンツ(MLB)|中堅|B|82,70,78,80
ダルビッシュ有|パドレス|投手|P|91,86,92,80
松井裕樹|パドレス|投手|P|92,80,84,40
菊池雄星|エンゼルス|投手|P|90,78,80,84
コービン・キャロル|Dバックス|中堅|B|82,80,96,84
`;
const MLB_TEAMS=['ドジャース','カブス','メッツ','オリオールズ','レッドソックス','カージナルス','ヤンキース','ブレーブス','フィリーズ','パドレス','ブルージェイズ','エンゼルス','パイレーツ','ロイヤルズ','タイガース','マリナーズ','レイズ','ジャイアンツ(MLB)','Dバックス'];
const REAL_PLAYERS=REAL_RAW.trim().split('\n').map(line=>{const [n,t,pos,k,st]=line.trim().split('|');const v=st.split(',').map(Number);
  const p={name:n,team:t,pos,kind:k,real:true,mlb:MLB_TEAMS.includes(t)};
  if(k==='B'){p.meet=v[0];p.pow=v[1];p.run=v[2];p.def=v[3];p.vel=40;p.ctl=40;p.brk=40;p.sta=50;}
  else{p.vel=v[0];p.ctl=v[1];p.brk=v[2];p.sta=v[3];p.meet=35;p.pow=35;p.run=45;p.def=60;}
  return p;});
const NUMBERS={'大谷翔平':17,'山本由伸':18,'佐々木朗希':17,'岡本和真':25,'村上宗隆':55,'坂本勇人':6,'近本光司':5,'佐藤輝明':8,'大山悠輔':3,'柳田悠岐':9,'近藤健介':3,'今井達也':48,'戸郷翔征':20,'ジャッジ':99,'トラウト':27,'ベッツ':50,'ハーパー':3,'ソト':22,'アクーニャJr.':13,'ダルビッシュ有':11,'千賀滉大':34,'鈴木誠也':27,'吉田正尚':7,'森友哉':10,'宮城大弥':13,'高橋宏斗':19,'伊藤大海':17,'早川隆久':21,'今永昇太':18,'菅野智之':19,'スキーンズ':30,'ゲレーロJr.':27,'タティスJr.':23,'フリーマン':5,'ウィットJr.':7,'ヘンダーソン':2,'スクーバル':29,'山田哲人':1,'筒香嘉智':25,'宮﨑敏郎':51,'浅村栄斗':3,'源田壮亮':6,'森下翔太':1,'中野拓夢':51,'吉川尚輝':2,'丸佳浩':8,'山川穂高':3,'周東佑京':23,'清宮幸太郎':21,'万波中正':66,'岡林勇希':1,'細川成也':55,'村上頌樹':41,'才木浩人':35,'東克樹':11,'森下暢仁':18,'床田寛樹':28,'小園海斗':51,'菊池涼介':33,'有原航平':17,'山﨑福也':18,'小島和哉':14,'隅田知一郎':16,'山下舜平大':12,'松井裕樹':1,'菊池雄星':16,'ヌートバー':21,'金河成':7,'李政厚':51,'フリオ・ロドリゲス':44,'ラッチマン':35,'コービン・キャロル':7,'牧秀悟':2}; /* IMP43-13: NUMBERS の重複キー（スクーバル:29 は前方の定義と同値）を削除 */
const FOREIGN_NAMES=['マルティネス','ジャクソン','オスナ','サンタナ','カリステ','モイネロ','レイエス','ポランコ','ソト','フランコ','セデーニョ','ジャッジ','アクーニャJr.','ベッツ','フリーマン','ハーパー','タティスJr.','ゲレーロJr.','トラウト','スキーンズ','ウィットJr.','ヘンダーソン','スクーバル','ラッチマン','フリオ・ロドリゲス','コービン・キャロル'];
const BEARD_NAMES=['ジャッジ','ハーパー','フリーマン','トラウト','ゲレーロJr.','ポランコ','レイエス','ダルビッシュ有'];

/* スター選手の見た目データ（自作似顔絵の特徴づけ用）: [肌,髪型0短1坊主2長3パーマ4モヒカン5七三6禿,髪色,髭0無1フル2ゴーティー3顎4口髭,眼鏡0無1眼鏡2サングラス,アイブラック,顔幅] */
const STAR_LOOKS={
'大谷翔平':[1,0,'#1c1c1e',0,0,0,1.0],'山本由伸':[1,0,'#1c1c1e',0,0,0,0.98],'佐々木朗希':[1,0,'#1c1c1e',0,0,0,0.96],
'ダルビッシュ有':[2,2,'#241a12',1,0,0,1.02],'千賀滉大':[1,0,'#1c1c1e',3,0,0,1.0],'今永昇太':[1,0,'#1c1c1e',0,1,0,0.98],
'菊池雄星':[1,2,'#1c1c1e',1,0,0,1.0],'松井裕樹':[1,2,'#1c1c1e',0,0,0,0.97],'今井達也':[1,2,'#1c1c1e',0,0,0,0.98],
'戸郷翔征':[1,1,'#1c1c1e',0,0,0,1.0],'森下暢仁':[1,1,'#1c1c1e',0,0,0,1.0],'宮城大弥':[1,0,'#4a2c14',0,0,0,0.98],
'伊藤大海':[1,2,'#2b1c10',0,0,0,0.98],'菅野智之':[1,0,'#1c1c1e',0,0,0,1.0],'村上宗隆':[1,0,'#1c1c1e',0,0,1,1.08],
'岡本和真':[1,1,'#1c1c1e',0,0,0,1.1],'坂本勇人':[1,0,'#5a3a1a',0,0,0,0.98],'山田哲人':[1,0,'#5a3a1a',0,0,0,0.99],
'柳田悠岐':[1,0,'#6a4423',3,0,0,1.0],'近藤健介':[1,0,'#1c1c1e',0,0,0,1.0],'吉田正尚':[1,0,'#1c1c1e',3,0,0,1.02],
'鈴木誠也':[1,0,'#1c1c1e',0,0,1,1.0],'森友哉':[1,1,'#1c1c1e',0,0,0,1.04],'山川穂高':[2,1,'#1c1c1e',0,0,0,1.12],
'清宮幸太郎':[1,2,'#1c1c1e',0,0,0,1.04],'万波中正':[3,0,'#14100c',0,0,0,1.0],'筒香嘉智':[1,1,'#1c1c1e',3,0,0,1.04],
'浅村栄斗':[1,0,'#1c1c1e',3,0,0,1.02],'丸佳浩':[1,1,'#1c1c1e',0,0,0,1.1],'菊池涼介':[1,0,'#5a3a1a',3,0,0,0.98],
'近本光司':[1,0,'#1c1c1e',0,0,0,0.97],'佐藤輝明':[1,0,'#1c1c1e',0,0,0,1.06],'大山悠輔':[1,0,'#1c1c1e',3,0,0,1.04],
'牧秀悟':[1,1,'#1c1c1e',0,0,0,1.02],'周東佑京':[1,0,'#1c1c1e',0,0,0,0.95],'ヌートバー':[2,0,'#5a3a1a',3,0,0,1.0],
'ジャッジ':[2,0,'#14100c',1,0,1,1.06],'トラウト':[1,0,'#3a2410',3,0,0,1.02],'ハーパー':[2,2,'#3a2410',1,0,1,1.0],
'ベッツ':[3,0,'#14100c',2,0,0,0.97],'ソト':[3,0,'#14100c',2,0,0,1.0],'アクーニャJr.':[3,4,'#c9a227',2,0,0,0.98],
'フリーマン':[1,0,'#4a2c14',1,0,0,1.0],'ゲレーロJr.':[3,2,'#14100c',1,0,0,1.06],'タティスJr.':[3,4,'#c9a227',1,0,1,0.98],
'スキーンズ':[1,0,'#3a2410',4,0,0,0.98],'スクーバル':[1,0,'#3a2410',1,0,0,1.0],'ウィットJr.':[3,0,'#14100c',0,0,0,0.97],
'ヘンダーソン':[1,0,'#3a2410',2,0,0,0.99],'ラッチマン':[1,0,'#4a2c14',1,0,0,1.02],'フリオ・ロドリゲス':[3,0,'#14100c',2,0,0,1.0],
'コービン・キャロル':[2,2,'#2b1c10',0,0,0,0.96],'金河成':[1,0,'#6a4423',0,0,0,0.99],'李政厚':[1,5,'#1c1c1e',0,0,0,0.99]
};
function nameHash(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h;}
function appearanceOf(p){
  const name=p.name||'選手',h=nameHash(name),foreign=FOREIGN_NAMES.includes(name);
  const sl=Array.isArray(STAR_LOOKS[name])?STAR_LOOKS[name]:null; // IMP39-3: 辞書引きは型で守る（name='__proto__' 等で継承プロパティが返ると似顔絵パラメータが壊れた）
  if(sl)return {skin:sl[0],hairStyle:sl[1],hairColor:sl[2],beardType:sl[3],beard:sl[3]>0,glasses:sl[4],eyeBlack:!!sl[5],faceW:sl[6],capStyle:h%5,number:(p.no||(typeof NUMBERS[name]==='number'?NUMBERS[name]:0)||(h%98)+1)}; // IMP39-3: 背番号辞書も数値だけを採用する
  return {skin:foreign?h%5:1+(h%2),hairStyle:h%7,hairColor:foreign?['#2b2b2b','#5a3a1a','#8a6a2f','#c9a227','#3a3a3a'][h%5]:'#1c1c1e',
    beardType:BEARD_NAMES.includes(name)?1:(foreign&&h%3===0)?2:0,beard:BEARD_NAMES.includes(name)||(foreign&&h%3===0),glasses:0,eyeBlack:false,faceW:0.96+(h%9)*0.02,capStyle:h%5,number:(p.no||(typeof NUMBERS[name]==='number'?NUMBERS[name]:0)||(h%98)+1)};
}
const TEAM_COLOR={'巨人':'#e8641c','阪神':'#c9a800','DeNA':'#009ad6','広島':'#e60012','ヤクルト':'#3aa655','中日':'#00418e','ソフトバンク':'#d9a400','日本ハム':'#2a6db0','ロッテ':'#444444','楽天':'#a50034','西武':'#1c4d9e','オリックス':'#243a7a','ドジャース':'#005a9c','カブス':'#0e3386','メッツ':'#ff5910','ヤンキース':'#132448','レッドソックス':'#bd3039','エンゼルス':'#ba0021','パドレス':'#2f241d','ブレーブス':'#ce1141','フィリーズ':'#e81828','ブルージェイズ':'#134a8e','パイレーツ':'#c4a600','ロイヤルズ':'#004687','タイガース':'#0c2340','オリオールズ':'#df4601','マリナーズ':'#005c5c','カージナルス':'#c41e3a','レイズ':'#092c5c','Dバックス':'#a71930','ジャイアンツ(MLB)':'#fd5a1e'};
const SKILLS=['パワーヒッター','安打製造機','韋駄天','守備職人','豪速球','変化球の鬼','鉄腕','勝負強い','神の目','ムードメーカー','サヨナラ男','奪三振王'];
const RARITIES=[['N',45],['R',30],['SR',17],['SSR',6.5],['LEGEND',1.5]];
function rollRarity(){let r=Math.random()*100;for(const [k,w] of RARITIES){if(r<w)return k;r-=w;}return 'N';}
const RAR_RANGE={N:[46,64],R:[58,72],SR:[68,82],SSR:[79,90],LEGEND:[87,99]};

/* ---------- 顔アート生成（自作プロシージャル描画：写真は使わない） ---------- */
const SKIN_TONES=['#ffe0bd','#f2c79b','#e0ac82','#c68863','#8d5524'];
const _portraitCache={};
const _facePhotoFailed=new Set(); // 写真の読み込みに失敗した顔キー（失敗した写真は生成顔へフォールバックし、肌色ベタ塗りのまま固定されないようにする）
function cachePut(key,val){_portraitCache[key]=val;const ks=Object.keys(_portraitCache);if(ks.length>160){for(let i=0;i<ks.length-160;i++){const t=_portraitCache[ks[i]];if(t&&t.isTexture)t.dispose();delete _portraitCache[ks[i]];}}return val;} // キャッシュ肥大防止（上限160件）
function drawFaceParts(x,ap,W,H,capColor,teamInit){
  // 顔パーツを描く共通処理（ポートレート用）
  const cx=W/2, cy=H*0.44, rx=W*0.27*(ap.faceW||1), ry=H*0.27, skin=SKIN_TONES[ap.skin];
  x.fillStyle='#8a5a33';x.fillRect(cx-rx*0.32,H*0.66,rx*0.64,H*0.1); // 首
  x.fillStyle=skin;x.beginPath();x.ellipse(cx-rx-2,cy+4,5,H*0.045,0,0,7);x.ellipse(cx+rx+2,cy+4,5,H*0.045,0,0,7);x.fill(); // 耳
  x.fillStyle=skin;x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);x.fill(); // 顔
  const bc=ap.hairColor==='#c9a227'?'rgba(120,90,20,0.6)':'rgba(40,26,18,0.6)';
  if(ap.beardType===1){x.fillStyle=bc;x.beginPath();x.ellipse(cx,cy+ry*0.52,rx*0.84,ry*0.54,0,0,Math.PI);x.fill();}
  else if(ap.beardType===2){x.fillStyle=bc;x.beginPath();x.ellipse(cx,cy+ry*0.78,rx*0.3,ry*0.22,0,0,7);x.fill();x.fillRect(cx-rx*0.42,cy+ry*0.52,rx*0.84,ry*0.13);}
  else if(ap.beardType===3){x.fillStyle=bc;x.beginPath();x.ellipse(cx,cy+ry*0.55,rx*0.85,ry*0.5,0,0,Math.PI);x.fill();x.fillStyle=skin;x.beginPath();x.ellipse(cx,cy+ry*0.5,rx*0.62,ry*0.4,0,0,Math.PI);x.fill();}
  else if(ap.beardType===4){x.fillStyle=bc;x.fillRect(cx-rx*0.4,cy+ry*0.5,rx*0.8,ry*0.14);}
  if(ap.eyeBlack){x.fillStyle='rgba(15,15,18,0.85)';x.fillRect(cx-rx*0.52,cy+ry*0.06,rx*0.3,ry*0.09);x.fillRect(cx+rx*0.22,cy+ry*0.06,rx*0.3,ry*0.09);}
  // 目・眉
  x.fillStyle='#fff';x.beginPath();x.ellipse(cx-rx*0.38,cy-ry*0.08,rx*0.17,ry*0.09,0,0,7);x.ellipse(cx+rx*0.38,cy-ry*0.08,rx*0.17,ry*0.09,0,0,7);x.fill();
  x.fillStyle='#241a12';x.beginPath();x.ellipse(cx-rx*0.38,cy-ry*0.08,rx*0.08,ry*0.075,0,0,7);x.ellipse(cx+rx*0.38,cy-ry*0.08,rx*0.08,ry*0.075,0,0,7);x.fill();
  x.strokeStyle='#2b2119';x.lineWidth=Math.max(2,W*0.014);x.beginPath();
  x.moveTo(cx-rx*0.56,cy-ry*0.3);x.lineTo(cx-rx*0.2,cy-ry*0.24);x.moveTo(cx+rx*0.56,cy-ry*0.3);x.lineTo(cx+rx*0.2,cy-ry*0.24);x.stroke();
  if(ap.glasses){x.strokeStyle=ap.glasses===2?'#101014':'#333a42';x.lineWidth=Math.max(2.4,W*0.016);
    x.strokeRect(cx-rx*0.58,cy-ry*0.22,rx*0.42,ry*0.3);x.strokeRect(cx+rx*0.16,cy-ry*0.22,rx*0.42,ry*0.3);
    x.beginPath();x.moveTo(cx-rx*0.16,cy-ry*0.1);x.lineTo(cx+rx*0.16,cy-ry*0.1);x.stroke();
    if(ap.glasses===2){x.fillStyle='rgba(10,10,16,0.75)';x.fillRect(cx-rx*0.56,cy-ry*0.2,rx*0.38,ry*0.26);x.fillRect(cx+rx*0.18,cy-ry*0.2,rx*0.38,ry*0.26);}}
  // 鼻・口
  x.strokeStyle='rgba(120,70,40,0.7)';x.lineWidth=Math.max(1.5,W*0.01);x.beginPath();x.moveTo(cx,cy+ry*0.08);x.lineTo(cx-rx*0.08,cy+ry*0.3);x.stroke();
  x.strokeStyle='#7a4636';x.lineWidth=Math.max(2,W*0.016);x.beginPath();x.arc(cx,cy+ry*0.48,rx*0.3,Math.PI*0.15,Math.PI*0.85);x.stroke();
  // 髪 or キャップ
  if(ap.capStyle<3){ // キャップ
    if(ap.hairStyle===2){x.fillStyle=ap.hairColor;x.fillRect(cx-rx*1.02,cy-ry*0.5,rx*0.18,ry*0.85);x.fillRect(cx+rx*0.84,cy-ry*0.5,rx*0.18,ry*0.85);} // 長髪はキャップ下から
    x.fillStyle=capColor;x.beginPath();x.ellipse(cx,cy-ry*0.52,rx*1.04,ry*0.62,0,Math.PI,0);x.fill();
    x.fillRect(cx-rx*1.25,cy-ry*0.6,rx*2.5,ry*0.16); // つば
    x.fillStyle='#fff';x.font='800 '+(W*0.11)+'px sans-serif';x.textAlign='center';x.fillText(teamInit,cx,cy-ry*0.52);
  }else{ // 髪型バリエーション
    x.fillStyle=ap.hairColor;
    if(ap.hairStyle===0){x.beginPath();x.ellipse(cx,cy-ry*0.78,rx*1.02,ry*0.42,0,Math.PI,0);x.fill();}
    else if(ap.hairStyle===1){x.beginPath();x.ellipse(cx,cy-ry*0.88,rx*0.99,ry*0.2,0,Math.PI,0);x.fill();} // 坊主
    else if(ap.hairStyle===2){x.beginPath();x.ellipse(cx,cy-ry*0.7,rx*1.06,ry*0.52,0,Math.PI,0);x.fill();x.fillRect(cx-rx*1.06,cy-ry*0.75,rx*0.2,ry*0.95);x.fillRect(cx+rx*0.86,cy-ry*0.75,rx*0.2,ry*0.95);} // 長髪
    else if(ap.hairStyle===3){for(let i=0;i<9;i++){x.beginPath();x.arc(cx-rx*0.8+i*rx*0.2,cy-ry*0.82+((i%2)*ry*0.1),rx*0.24,0,7);x.fill();}} // パーマ
    else if(ap.hairStyle===4){x.beginPath();x.ellipse(cx,cy-ry*0.8,rx*1.0,ry*0.3,0,Math.PI,0);x.fill();x.fillRect(cx-rx*0.16,cy-ry*1.35,rx*0.32,ry*0.6);} // モヒカン
    else if(ap.hairStyle===5){x.beginPath();x.ellipse(cx,cy-ry*0.8,rx*1.0,ry*0.38,0,Math.PI,0);x.fill();x.fillStyle=skin;x.fillRect(cx-rx*0.95,cy-ry*0.86,rx*0.24,ry*0.16);} // 七三（分け目）
    // 6: スキンヘッド（何も描かない）
  }
}
function photoOf(p){ // 本人が設定した実写真（在籍選手は id キー優先。同名の別人へ写真が引き継がれないよう、名前キーは id を持たない表示専用オブジェクト=殿堂のみ参照する）
  if(typeof S==='undefined'||!S||!S.photos||!p)return null;
  if(p.id!=null&&S.photos['id'+p.id])return S.photos['id'+p.id];
  if(p.id==null&&p.name&&S.photos[p.name])return S.photos[p.name];
  return null;
}
function drawPortrait(p){
  const photo=photoOf(p);if(photo)return photo; // 本人が設定した実写真を最優先
  const _ovrP9=p.kind==='P'?Math.round((p.vel+p.ctl+p.brk+p.sta)/4):Math.round((p.meet+p.pow+p.run+p.def)/4);const _tier9=(p.rarity==='LEGEND'||(p.real&&_ovrP9>=88))?'leg':(p.rarity==='SSR'||(p.real&&_ovrP9>=82))?'ssr':'';
  const ap=appearanceOf(p);
  const key=(p.name||'')+(p.team||'')+'|'+(p.pos||'')+'|'+(p.rarity||'')+'|'+(p.kind||'')+'|'+_tier9+'|'+ap.number;if(_portraitCache[key])return _portraitCache[key]; /* IMP43-10: 背番号（ap.number）もキーへ含める（同名・同球団・同位置で背番号だけ違う選手の番号が先勝ちしていた） */ // IMP42-9: フレーム区分（現在の総合値で決まる leg/ssr）もキーへ含める（従来はキー外の値で枠が決まり、育成で境界を跨いでも古い枠の似顔絵が返り続けた） // キーに守備位置・レア度・種別も含める（従来は名前＋球団だけで、名前帯の位置表記や LEGEND/SSR 枠が同名の別選手のものに先勝ちしていた）
  const W=168,H=200,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const tc=typeof TEAM_COLOR[p.team]==='string'?TEAM_COLOR[p.team]:'#1858a8'; /* IMP43-10: ap はキー計算時の取得を使い回す */ // IMP39-3: team='__proto__'/'constructor' では継承値が truthy に返りフォールバックが効かず、addColorStop へ非文字列を渡して描画全体が落ちた
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,tc);g.addColorStop(1,'#0a1c33');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle='rgba(255,255,255,0.13)';x.beginPath();x.arc(W/2,H*0.42,W*0.42,0,7);x.fill();
  // ユニフォーム（肩）
  x.fillStyle=tc;x.beginPath();x.moveTo(W*0.08,H);x.lineTo(W*0.3,H*0.72);x.lineTo(W*0.7,H*0.72);x.lineTo(W*0.92,H);x.closePath();x.fill();
  x.fillStyle='#fff';x.fillRect(W*0.47,H*0.74,W*0.06,H*0.26);
  x.fillStyle='#fff';x.font='800 21px sans-serif';x.textAlign='center';x.fillText(ap.number,W/2,H*0.97);
  drawFaceParts(x,ap,W,H,tc,(p.team||'★').charAt(0));
  // レア度フレーム（LEGEND=金、SSR=銀）
  const isLeg=_tier9==='leg', isSsr=_tier9==='ssr'; // IMP42-9: フレーム判定はキー計算時の区分と単一化する
  if(isLeg){const lg=x.createLinearGradient(0,0,W,H);lg.addColorStop(0,'#fff3b0');lg.addColorStop(0.5,'#d4af37');lg.addColorStop(1,'#fff3b0');
    x.strokeStyle=lg;x.lineWidth=9;x.strokeRect(4,4,W-8,H-8);
    x.fillStyle='#d4af37';x.fillRect(0,0,W,20);x.fillStyle='#231a00';x.font='800 12.5px sans-serif';x.fillText('★ LEGEND ★',W/2,14.5);}
  else if(isSsr){x.strokeStyle='#cfd8e3';x.lineWidth=6;x.strokeRect(3,3,W-6,H-6);
    x.fillStyle='#cfd8e3';x.fillRect(0,0,W,17);x.fillStyle='#14202e';x.font='800 11px sans-serif';x.fillText('★ SSR ★',W/2,12.5);}
  // 名前帯（長い名前はフォントを縮小してはみ出しを防ぐ）
  x.fillStyle='rgba(4,16,30,0.88)';x.fillRect(0,H-30,W,30);
  const nmTxt=(p.name||'')+'｜'+(p.team||'')+' '+(p.pos||'');
  x.fillStyle='#ffd94d';x.font='800 '+(nmTxt.length>17?10.5:nmTxt.length>13?12:14)+'px sans-serif';x.textAlign='center';
  x.fillText(nmTxt,W/2,H-10);
  const url=cv.toDataURL();return cachePut(key,url);
}
function drawFaceTexture(p){
  // 3D頭部前面に貼る顔テクスチャ（本人が写真を設定していればその写真を使う）
  const key='face'+((typeof p.id==='number')?('id'+p.id):('nm'+(p.name||'')+'|'+(p.team||'')));if(_portraitCache[key])return _portraitCache[key]; // キーは同一性で引く：在籍選手は数値 id（同名の別選手と混線しない）、CPU打者の一時ID（'cpu'+打順）は選手の同一性ではないので名前+球団キーにする（別チーム・別選手の顔が貼られる衝突の解消）
  const photoSrc=photoOf(p);
  if(photoSrc&&!_facePhotoFailed.has(key)){
    const cv=document.createElement('canvas');cv.width=128;cv.height=128;const cx2=cv.getContext('2d');
    cx2.fillStyle='#f2c79b';cx2.fillRect(0,0,128,128);
    const tx=cachePut(key,new THREE.CanvasTexture(cv));
    const img=new Image();img.onload=()=>{const s=Math.max(128/img.width,128/img.height);cx2.drawImage(img,(128-img.width*s)/2,(128-img.height*s)/2,img.width*s,img.height*s);tx.needsUpdate=true;};img.onerror=()=>{_facePhotoFailed.add(key);delete _portraitCache[key];};img.src=photoSrc; // 読み込み失敗時はキャッシュを捨てて生成顔へフォールバック（従来は onerror がなく、壊れた写真だと3Dの顔が肌色ベタ塗りのまま固定された）
    return tx;
  }
  const W=128,H=128,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const ap=appearanceOf(p);
  const cx=64,cy=66,rx=40,ry=44;
  x.fillStyle='#fff';x.beginPath();x.ellipse(cx-rx*0.38,cy-6,7,4.4,0,0,7);x.ellipse(cx+rx*0.38,cy-6,7,4.4,0,0,7);x.fill();
  x.fillStyle='#241a12';x.beginPath();x.ellipse(cx-rx*0.38,cy-6,3.4,3.6,0,0,7);x.ellipse(cx+rx*0.38,cy-6,3.4,3.6,0,0,7);x.fill();
  x.strokeStyle='#2b2119';x.lineWidth=3;x.beginPath();x.moveTo(cx-22,cy-17);x.lineTo(cx-8,cy-14);x.moveTo(cx+22,cy-17);x.lineTo(cx+8,cy-14);x.stroke();
  x.strokeStyle='rgba(120,70,40,0.8)';x.lineWidth=2;x.beginPath();x.moveTo(cx,cy+6);x.lineTo(cx-3,cy+15);x.stroke();
  x.strokeStyle='#7a4636';x.lineWidth=2.6;x.beginPath();x.arc(cx,cy+18,12,Math.PI*0.15,Math.PI*0.85);x.stroke();
  if(ap.beardType===1){x.fillStyle='rgba(40,26,18,0.5)';x.beginPath();x.ellipse(cx,cy+26,34,21,0,0,Math.PI);x.fill();}
  else if(ap.beardType===2){x.fillStyle='rgba(40,26,18,0.55)';x.beginPath();x.ellipse(cx,cy+38,12,8,0,0,7);x.fill();x.fillRect(cx-17,cy+24,34,5);}
  else if(ap.beardType===4){x.fillStyle='rgba(40,26,18,0.6)';x.fillRect(cx-16,cy+24,32,5);}
  if(ap.eyeBlack){x.fillStyle='rgba(15,15,18,0.85)';x.fillRect(cx-24,cy+2,13,4);x.fillRect(cx+11,cy+2,13,4);}
  const tx=new THREE.CanvasTexture(cv);return cachePut(key,tx);
}
let uidC=1;
function genPlayer(kind,rarity,scale){
  rarity=rarity||rollRarity(); const [lo,hi]=RAR_RANGE[rarity];
  const g=()=>clamp(Math.round(rf(lo,hi)+(scale||0)),20,99);
  const p={id:uidC++,name:pick(SURNAMES)+' '+pick(FIRSTNAMES),age:ri(18,32),kind,rarity,
    meet:g(),pow:g(),run:g(),def:g(),vel:g(),ctl:g(),brk:g(),sta:g(),
    lv:1,exp:0,potential:pick(['S','A','A','B','B','C']),skill:null,
    ss:{ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,g:0,l:0,sv:0,pg:0},career:{ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,l:0,sv:0,g:0,pg:0,seasons:0},retired:false};
  if(Math.random()<0.3||rarity==='SSR'||rarity==='LEGEND') p.skill=pick(SKILLS);
  if(rarity==='LEGEND'){p.age=ri(19,26);p.potential='S';}
  p.pos= kind==='P'? '投手' : pick(['捕手','一塁','二塁','三塁','遊撃','左翼','中堅','右翼']);
  return p;
}
function overall(p){return p.kind==='P'?Math.round((p.vel+p.ctl+p.brk+p.sta)/4):Math.round((p.meet+p.pow+p.run+p.def)/4);}
function growKeys(p){if(p.kind==='P')return ['vel','ctl','brk','sta'];if(p.skill==='二刀流')return ['meet','pow','run','def','vel','ctl','brk','sta'];return ['meet','pow','run','def'];} // 成長系が伸ばす能力の集合。二刀流は打者（kind='B'）として生成されても投手能力を持ち実際に登板するため、両方を対象にする（従来は kind だけで選んでいたため二刀流の投手能力が特訓・Lvアップ・キャンプ・年越しの全てで永遠に固定だった）

/* ---------- セーブデータ ---------- */
const SAVE_KEY='dreamPennant3D_v1';
let S=null;
function newSave(){
  uidC=1;
  const players=[];
  for(let i=0;i<11;i++) players.push(genPlayer('B', i===0?'SR':(i<3?'R':'N')));
  for(let i=0;i<5;i++) players.push(genPlayer('P', i===0?'SR':(i<2?'R':'N')));
  // 主人公：最初から少し強い「あなた」枠
  players[0].name='小林 タツ'; players[0].skill='サヨナラ男'; players[0].hero=true; // IMP41-4: 主人公の識別は名前でなく hero フラグにする（同名の別人が放出・引退から不死化していた）
  const st={year:1,gameNo:1,phase:'season',coins:600,tp:20,fans:1500,stadiumLv:1,
    players,standings:null,career:{wins:0,losses:0,draws:0,titles:0,japan:0,seasons:0,hits:0,hr:0,ks:0,games:0},
    hof:[],ach:[],missions:null,lastIdle:Date.now(),news:['球団創設！ ドリームスターズの長い物語が始まる。'],rival:'戸郷翔征',hrRace:null,settings:{se:1,crowd:1,mute:false},tutoDone:false,rulesSeen:false,scoutPity:0, /* IMP44: 初回ガイド（ルール説明）を見たかどうか */
    champYear:[],photos:{}}; // IMP40-20: 読み書きの無いデッドフィールド playoff を新セーブから外した（旧セーブ分は load の既知キー整理で落ちる）
  st.standings=freshStandings();
  return st;
}
function freshStandings(){
  const t=[{name:'ドリームスターズ',w:0,l:0,d:0}];
  CPU_TEAMS.forEach(c=>t.push({name:c.name,w:0,l:0,d:0}));
  return t;
}
let saveDirty=true; // 自動セーブ用 dirty フラグ：前回の保存成功後に S が変化したか（変化なしなら20秒ごとの全量 JSON 化を丸ごと省く）
function touch(){saveDirty=true;}
function addCoins(n){S.coins=Math.min(999999999,Math.max(0,(typeof S.coins==='number'&&isFinite(S.coins)?S.coins:0)+(n||0)));} // IMP39-11: コイン加算の共通経路（上限クランプを全経路に寄せ、上限超え分が次回 load で静かに消える不整合を塞ぐ）
function addTp(n){S.tp=Math.min(999999999,Math.max(0,(typeof S.tp==='number'&&isFinite(S.tp)?S.tp:0)+(n||0)));} // IMP39-11: TP も同じ共通経路にする // 主要な変更処理（試合終了・スカウト・特訓・トレード・キャンプ・球場拡張・ミッション受取・放置受取・設定/写真変更）から呼ぶ
let _deferSave=false,_pendingSave=false; /* IMP43-2: load中の精算由来の保存を遅延するためのフラグ */
function save(){if(_deferSave){_pendingSave=true;return;}try{S.lastSave=Date.now();if(S.news&&S.news.length>30)S.news=S.news.slice(0,30);const _sv=Object.assign({},S);delete _sv._fireworks;delete _sv._night;delete _sv._fireworksSpin; /* IMP40-16: 花火スピンの一時フラグも保存しない */ if(_sv.missions&&Array.isArray(_sv.missions.list))_sv.missions=Object.assign({},_sv.missions,{list:_sv.missions.list.map(m=>{if(!m||typeof m!=='object')return m;const _mc=Object.assign({},m);delete _mc._notified;return _mc;})}); /* IMP43-12: 保存時も _notified を落とす（IMP39-17 の一時フラグ方針に揃える） */
  const raw=JSON.stringify(_sv); // IMP39-17: 一時フラグ（勝利花火・夜フラグ）はセーブへ残さない（結果モーダル表示中の自動セーブで永続化され、次回起動時に古い花火が上がっていた）
  try{const prev=localStorage.getItem(SAVE_KEY);if(prev&&prev!==raw&&prev.length<5500000)localStorage.setItem(SAVE_KEY+'_bak',prev);}catch(_){} // 上書き前のセーブをバックアップに残す（N64：破損時の復旧用）。上限は写真上限（約4.2M文字）と整合させた 5.5M文字（従来の1.5MBでは写真多めのセーブでバックアップが古いまま凍結し、復旧で進行が大きく巻き戻った）
  localStorage.setItem(SAVE_KEY,raw);saveDirty=false;}catch(e){if(!window._saveWarned){window._saveWarned=true;try{toast('⚠ セーブに失敗した。写真データの容量オーバーかも（写真を減らすと直ることがある）',5200);}catch(_){}}}} // ニュースは最新30件にキャップ（セーブ肥大防止）。失敗時は一度だけ警告する（無言で巻き戻る事故を防ぐ）
function capStandings(){if(!Array.isArray(S.standings))return;S.standings.forEach(t=>{if(!t||typeof t!=='object')return;let over=t.w+t.l+t.d-24;if(over>0){const cd=Math.min(t.d,over);t.d-=cd;over-=cd;const cl=Math.min(t.l,over);t.l-=cl;over-=cl;t.w=Math.max(0,t.w-over);}});} /* IMP43-3: 24戦キャップを関数化（load序盤と matchLive 精算後の2回使う） */
function load(){if(loadFrom(false))return true;if(loadFrom(true))return true;
  try{const r1=localStorage.getItem(SAVE_KEY),r2=localStorage.getItem(SAVE_KEY+'_bak');if(r1||r2)localStorage.setItem(SAVE_KEY+'_corrupt',JSON.stringify({main:r1,bak:r2,at:Date.now()}));}catch(_){} // 本体・バックアップ両方の修復に失敗した時だけ初期化する。その際も元データは _corrupt に退避する（従来は修復中の例外1つで新規セーブが本体とバックアップを両方上書きし、復旧手段ごと消えた）
  S=newSave();S.v2=1;window._corruptNotice=true;save();return false;} // IMP41-17: 破損退避が起きたことを起動画面で知らせる
function loadFrom(useBak){
  try{let raw=useBak?localStorage.getItem(SAVE_KEY+'_bak'):localStorage.getItem(SAVE_KEY);if(useBak&&!raw)return false;
  if(raw){try{S=JSON.parse(raw);}catch(_e){ if(useBak)throw _e; // バックアップ側のパース失敗は呼び出し側（初期化前の _corrupt 退避）に任せる
    // 本体が壊れていたらバックアップから復旧する（N64）
    const bak=localStorage.getItem(SAVE_KEY+'_bak');if(bak){S=JSON.parse(bak);raw=bak;setTimeout(()=>{try{toast('⚠ セーブが壊れていたので、バックアップから復旧した（少し前の状態に戻っていることがある）');}catch(_){}},1500);}else throw _e;}
    // セーブ修復：古い/壊れたセーブでも落ちないよう、欠けた中核フィールドを既定値で補う（キーは dreamPennant3D_v1 のまま）
    if(!S||typeof S!=='object')throw new Error('bad save');
    ['coins','tp','fans','year','gameNo','campYear','tradeYear','scoutPity','stadiumLv'].forEach(k=>{if(typeof S[k]==='string'&&S[k].trim()!==''&&isFinite(S[k]))S[k]=Number(S[k]);}); // 数値文字列を数値へ直す（">=" や isFinite は文字列を素通りさせ、S.coins+= が文字列連結になってコインが壊れていた）
    if(!Array.isArray(S.players)||!S.players.length)S.players=newSave().players;
    S.players=S.players.filter(p=>p&&typeof p==='object');if(!S.players.length)S.players=newSave().players; // 壊れた/復元データに文字列や null 等の非オブジェクトが混ざっていても、下の修復処理で落ちて起動不能にならないようにする
    S.players.forEach(p=>{['meet','pow','run','def','vel','ctl','brk','sta','lv','exp','age','form','inj'].forEach(k=>{if(typeof p[k]==='string'&&isFinite(p[k]))p[k]=Number(p[k]);}); // 能力値等の数値文字列も数値へ直す
      if(typeof p.name!=='string'||!p.name)p.name=pick(SURNAMES)+' '+pick(FIRSTNAMES); // 名前が非文字列だと nameHash の charCodeAt で例外になり描画系が軒並み落ちた
      if(p.team!=null&&typeof p.team!=='string')delete p.team;
      if(!p.ss||typeof p.ss!=='object'||Array.isArray(p.ss))p.ss={ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,g:0,l:0,sv:0,pg:0}; // IMP41-11 // 型が壊れた ss（文字列等）は初期化する（従来は falsy チェックだけで、truthy な非オブジェクトへの代入が strict モードで例外になり load 全体が落ちた。career 側の型チェックに揃える）
      ['ab','h','hr','rbi','sb','ip','k','er','w','g','l','sv','sbf','pg'].forEach(k=>{if(typeof p.ss[k]==='string'&&isFinite(p.ss[k]))p.ss[k]=Number(p.ss[k]);if(typeof p.ss[k]!=='number'||!(p.ss[k]>=0)||!isFinite(p.ss[k]))p.ss[k]=0;else p.ss[k]=Math.floor(p.ss[k]);}); // 出場/敗戦/セーブ/盗塁死も旧セーブで欠けていたら0で補う（従来は w までしか修復されず、表示側の ||0 頼みだった） // IMP38-1: ss にも career と同じ isFinite チェックと整数化を入れる（Infinity が >=0 を素通りして防御率0.00固定・投球回Infinity表示になり、小数も「本1.5」と出ていた）
      if(p.lv==null||!(p.lv>=1))p.lv=1;if(p.exp==null||!(p.exp>=0))p.exp=0;p.lv=Math.min(Math.floor(p.lv),999);p.exp=Math.min(Math.floor(p.exp),1000000); // IMP39-6: 経験値も整数化する（「あと17.3exp」と表示されていた）
      p.name=p.name.slice(0,40); // IMP39-8: 名前は40文字で切る（巨大文字列で nameHash や各所の描画が重くなるのを防ぐ。通常生成の名前は範囲内）
      if(p.ss.h>p.ss.ab)p.ss.h=p.ss.ab;if(p.ss.hr>p.ss.h)p.ss.hr=p.ss.h;if(p.career.h>p.career.ab)p.career.h=p.career.ab;if(p.career.hr>p.career.h)p.career.hr=p.career.h; // IMP39-7: 成績の相互整合（安打≦打数、本塁打≦安打）を今季・通算とも揃える（h>ab のままだと打率ランキングの生比率が 5.000 等になって壊れた）
      // 年齢・調子・故障・能力値の欠損/NaNを補完（欠けたままだと年越し処理で年齢がNaN化し引退判定が壊れる）
      if(!(p.age>=15&&p.age<=60))p.age=25; else p.age=Math.floor(p.age); // IMP38-4: 年齢も整数化する（25.5歳と表示されていた）
      if(p.form==null||isNaN(p.form))p.form=0; else p.form=clamp(Math.round(p.form),-2,2); // IMP38-4: 調子も整数化してからクランプ
      if(p.inj==null||isNaN(p.inj)||p.inj<0)p.inj=0; else p.inj=Math.min(30,Math.floor(p.inj)); // IMP38-4: 故障期間も整数化＋上限30試合（9999等の巨大値で実質永久故障になっていた）
      ['meet','pow','run','def','vel','ctl','brk','sta'].forEach(k=>{if(!(p[k]>=0))p[k]=50;else p[k]=Math.min(99,Math.round(p[k]));});
      if(!p.pos)p.pos=p.kind==='P'?'投手':'控え';
      if(!p.career||typeof p.career!=='object')p.career={ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,l:0,sv:0,g:0,pg:0,seasons:0}; // 通算成績（旧セーブはゼロから補完） // IMP42-1: pg も補完する
      ['ab','h','hr','rbi','sb','sbf','ip','k','er','w','l','sv','g','pg','seasons'].forEach(k=>{if(typeof p.career[k]==='string'&&isFinite(p.career[k]))p.career[k]=Number(p.career[k]);if(typeof p.career[k]!=='number'||!(p.career[k]>=0)||!isFinite(p.career[k]))p.career[k]=0;else p.career[k]=Math.floor(p.career[k]);}); // 数値文字列も数値へ直す（文字列のままだと年越し積算が文字列連結になり通算が水増しされた） // IMP39-6: 通算も整数化する（小数で「通算10.5本」と出ていた）
      if(!p.potential)p.potential='B';
      if(!['B','P'].includes(p.kind))p.kind=(p.pos==='投手')?'P':'B'; // 不正な文字列値も直す（従来は欠損時しか補完せず、kind='X' の選手が打者/投手どちらの画面からも消えたまま人数だけ数えられ、試合が助っ人埋めになっていた）
      if(!['N','R','SR','SSR','LEGEND'].includes(p.rarity))p.rarity='N'; // レア度も同様（不正値だと絞り込み・枠表示・レア度クラスが黙って壊れた）
      if(p.no!=null){if(typeof p.no==='string'&&isFinite(p.no))p.no=Number(p.no);if(typeof p.no!=='number'||!(p.no>=0&&p.no<=99))delete p.no;else p.no=Math.floor(p.no);} // IMP36-2: 背番号も数値修復する（未検証だと復元セーブ経由で文字列が選手カードの innerHTML に混入した）
      if(p.skill!=null&&!(SKILLS.includes(p.skill)||p.skill==='二刀流'||p.skill==='お化けフォーク'))p.skill=null; // IMP37-1: 特技も正規化する（未検証だと壊れた値が「特技：[object Object]」と表示され、二刀流等の判定も黙って外れた。正規の特技は SKILLS＋実在選手専用の二刀流/お化けフォーク）
      if(!['捕手','一塁','二塁','三塁','遊撃','左翼','中堅','右翼','投手','DH','控え'].includes(p.pos))p.pos=p.kind==='P'?'投手':'控え'; // IMP37-2: 守備位置も正規化する（従来は欠損時しか補完せず、不正な位置の選手は守備配置・位置順ソートから黙って外れた）
      if(!['S','A','B','C'].includes(p.potential))p.potential='B'; // IMP37-3: 将来性も正規化する（従来は欠損時しか補完せず、不正値がカードにそのまま表示された）
      p.real=p.real===true; // IMP38-5: 実在フラグも真偽値へ厳密化する（文字列 'false' が truthy で実在扱いになり、通常選手が放出不能のまま枠を占有していた。IMP37-4 の tutoDone と同じ方針）
      if(p.lastPitGame!=null&&!(typeof p.lastPitGame==='number'&&isFinite(p.lastPitGame)&&Math.floor(p.lastPitGame)===p.lastPitGame&&p.lastPitGame>=1&&p.lastPitGame<=999))delete p.lastPitGame; // IMP38-2: 前回登板の試合番号も検証する（未検証だと文字列が試合開始モーダルへ無エスケープで混入し、休養判定も NaN で黙って外れた）
    });
    if(!['season','cs','js','draft'].includes(S.phase))S.phase='season';
    if(typeof S.campYear!=='number'||!(S.campYear>=0)||!isFinite(S.campYear))S.campYear=0;if(typeof S.tradeYear!=='number'||!(S.tradeYear>=0)||!isFinite(S.tradeYear))S.tradeYear=0; // 文字列等の truthy な異常値も数値修復する（従来は ==null の時しか補完せず、厳密等価の年1回ガードが素通りしていた）
    if(S.hrRace!=null&&!Array.isArray(S.hrRace))S.hrRace=null;
    if(Array.isArray(S.hrRace))S.hrRace=S.hrRace.filter(r=>r&&typeof r==='object'&&typeof r.name==='string'); // hrRace の要素も検証する（null・プリミティブ要素があると下の 0 本化で例外になり、修復全体が巻き戻っていた）。名前が文字列でない要素も除く（レース表示の esc は通っても別人格として残り続けた）
    if(Array.isArray(S.hrRace))S.hrRace.forEach(r=>{if(typeof r.hr==='string'&&isFinite(r.hr))r.hr=Number(r.hr);if(typeof r.hr!=='number'||!(r.hr>=0)||!isFinite(r.hr))r.hr=0;else r.hr=Math.floor(r.hr);}); // 本数も数値化する（文字列/NaN のままだとレースの並び替えが NaN 比較になり順位が不定で、表示も「NaN本」になっていた）
    if(Array.isArray(S.hrRace))S.hrRace.forEach(r=>{if(r.team!=null&&typeof r.team!=='string')delete r.team;});
    if(Array.isArray(S.hrRace)){const _seenR=new Set();S.hrRace=S.hrRace.filter(r=>{const k=r.name+'|'+(r.team||'');if(_seenR.has(k))return false;_seenR.add(k);return true;}).slice(0,10);S.hrRace.forEach(r=>{r.name=r.name.slice(0,40);});} // IMP40-4/5: レースは同名+球団で重複排除し最大10件、名前は選手名と同じ40文字に切る（無制限だと毎試合の走査と描画が重くなった） // IMP38-6: レース要素の所属チームも文字列だけにする（オブジェクトだと同一性キーが [object Object] になり、同名別球団の除外判定が壊れた）
    // 開幕前（第1戦・全チーム未勝利）なのに本塁打王レースに本数が入っている旧セーブは0本へ戻す
    if(Array.isArray(S.hrRace)&&S.gameNo===1&&Array.isArray(S.standings)&&S.standings.every(t=>!t||typeof t!=='object'||(!(t.w>0)&&!(t.l>0)&&!(t.d>0))))S.hrRace.forEach(r=>{r.hr=0;}); // standings 要素の修復（後段）より前に走るため、要素が null でも例外にしない
    if(S.missions!=null&&(!S.missions||!Array.isArray(S.missions.list)))S.missions=null;
    if(!Array.isArray(S.standings)||S.standings.length!==6)S.standings=freshStandings();
    S.standings=S.standings.map((t,i)=>{ // 順位表の要素自体が壊れている（null・数値欠損）ケースも修復する（従来は配列の長さしか見ておらず、要素1つの破損で myRank が落ちて起動直後に巻き戻っていた）
      if(!t||typeof t!=='object')return {name:i===0?'ドリームスターズ':(CPU_TEAMS[i-1]?CPU_TEAMS[i-1].name:'チーム'+i),w:0,l:0,d:0};
      if(typeof t.name!=='string'||!t.name)t.name=i===0?'ドリームスターズ':(CPU_TEAMS[i-1]?CPU_TEAMS[i-1].name:'チーム'+i);
      ['w','l','d'].forEach(k=>{if(typeof t[k]==='string'&&isFinite(t[k]))t[k]=Number(t[k]);if(typeof t[k]!=='number'||!(t[k]>=0)||!isFinite(t[k]))t[k]=0;else t[k]=Math.floor(t[k]);});return t;}); // IMP39-6: 勝敗分も整数化する（「3.5勝」「残20.5」と表示されていた）
    {const _stdNames=['ドリームスターズ'].concat(CPU_TEAMS.map(c=>c.name));S.standings.forEach((t,i)=>{if(!_stdNames.includes(t.name))t.name=_stdNames[i]||('チーム'+i);});}
    capStandings(); // IMP41-6: 今季順位表は24戦の枠内へ正規化する（w:100 の復元セーブでリーグ優勝・CS進出を横取りできた。削る順は勝率への影響が小さい 分→敗→勝） // IMP40-5: 順位表のチーム名は固定6名へ寄せる（文字列なら何でも保持され、巨大名が順位表と変動スナップショットへ入り続けていた）
    if(!S.career||typeof S.career!=='object')S.career={wins:0,losses:0,draws:0,titles:0,japan:0,seasons:0,hits:0,hr:0,ks:0,games:0};
    ['wins','losses','draws','titles','japan','seasons','hits','hr','ks','games'].forEach(k=>{if(typeof S.career[k]==='string'&&isFinite(S.career[k]))S.career[k]=Number(S.career[k]);if(typeof S.career[k]!=='number'||!(S.career[k]>=0)||!isFinite(S.career[k]))S.career[k]=0;else S.career[k]=Math.floor(S.career[k]);}); // IMP39-6: 球団通算も整数化する // 数値文字列も数値へ直す（文字列のままだと試合終了時の加算が文字列連結になり通算安打等が水増しされた） // 球団通算の数値も修復する（文字列/NaNのままだと通算表示と実績判定が NaN 化していた）
    if(S.coins==null)S.coins=600;if(S.tp==null)S.tp=20;if(S.fans==null)S.fans=1500;
    // 数値フィールドの異常値（文字列/NaN/負数/球場Lv範囲外）も修復する（壊れたセーブでHUD表示や球場名が壊れるのを防ぐ）
    ['coins','tp','fans'].forEach(k=>{if(typeof S[k]!=='number'||!(S[k]>=0)||!isFinite(S[k]))S[k]=k==='fans'?1500:k==='tp'?20:600;});
    ['coins','tp','fans'].forEach(k=>{S[k]=Math.floor(S[k]);if(S[k]>999999999)S[k]=999999999;}); // IMP39-6: 所持系も整数化する（内部値が .5 を引きずっていた）
    S.fans=Math.min(999999,Math.max(300,S.fans)); // IMP42-2: fans は所持量でなくレート係数（gate=fans×0.004、放置=fans/600/分）なので桁を分離する（上限999,999,999のままだと復元セーブ1つで収入が崩壊した。通常到達は1季で数千〜1万程度）。下限も finishMatch の300へ揃える
    S.campYear=Math.floor(S.campYear);S.tradeYear=Math.floor(S.tradeYear); // IMP39-6: 年1回ガードの年も整数化する（小数だと厳密等価の前提が緩んだ） // IMP38-8: 所持系にも上限を付ける（1e308級の有限値が通ると加算で Infinity 化し、次回 load の有限チェックで初期値へ巻き戻る静かな資産消失が起きた）
    if(!(S.gameNo>=1)||!isFinite(S.gameNo))S.gameNo=1;if(!(S.year>=1)||!isFinite(S.year))S.year=1;
    S.gameNo=Math.min(999,Math.floor(S.gameNo));S.year=Math.min(9999,Math.floor(S.year));if(S.phase==='season'&&S.gameNo>25)S.gameNo=25; // IMP40-18: シーズン中は第25戦までに丸める（500等のままだと「第500戦 / 24」表示で1試合消化するまで終了処理に入らなかった） // 節・年は整数化して上限も付ける（小数のままだと HUD が「第1.5戦」、巨大値だと「第99999戦」と表示された）
    S.stadiumLv=clamp(Math.round(S.stadiumLv)||1,1,10);
    if(!S.stadiumLv)S.stadiumLv=1;if(!S.phase)S.phase='season';if(!S.gameNo)S.gameNo=1;if(!S.year)S.year=1;
    if(!['season','cs','js','draft'].includes(S.phase))S.phase='season';if(S.rival!=null&&typeof S.rival!=='string')S.rival=null;if(typeof S.rival==='string')S.rival=S.rival.slice(0,40); // IMP40-5: 宿敵名も40文字で切る
    if(typeof S.rival==='string'&&!RIVAL_CANDS.includes(S.rival))S.rival=pick(RIVAL_CANDS); // IMP42-5: 旧候補（今井・宮城・高橋・伊藤など到達不能な宿敵）のセーブは到達可能な候補へ移行する // フェーズが想定外の文字列だと各画面の分岐が総崩れになるため正規化する。宿敵名も文字列でなければ捨てる
    if(!Array.isArray(S.news))S.news=['球団創設！ ドリームスターズの長い物語が始まる。'];
    S.news=S.news.filter(n=>typeof n==='string').map(n=>n.slice(0,200)); /* IMP39-8 */if(!S.news.length)S.news=['球団創設！ ドリームスターズの長い物語が始まる。']; // ニュース要素も文字列だけに絞る（オブジェクト要素が混ざるとホームで「📰 [object Object]」と表示された）
    if(!Array.isArray(S.hof))S.hof=[];
    S.hof=S.hof.filter(h=>h&&typeof h==='object'&&typeof h.name==='string'); // 殿堂の要素も検証する（null要素があると記録パネルの h.name で落ちていた）
    S.hof=S.hof.slice(-200); // IMP39-8: 殿堂は直近200件まで（無制限だと記録パネルの全件描画が重くなった）
    S.hof.forEach(h=>{h.name=h.name.slice(0,40); /* IMP40-5 */if(typeof h.note==='string')h.note=h.note.slice(0,120);if(typeof h.year==='string'&&isFinite(h.year))h.year=Number(h.year);if(typeof h.year!=='number'||!(h.year>=1)||!isFinite(h.year))h.year=(typeof S.year==='number'&&isFinite(S.year)&&S.year>=1)?Math.floor(S.year):1;else h.year=Math.floor(h.year);if(typeof h.note!=='string')h.note='';}); // 殿堂の年・ノートも正規化する（年がオブジェクト等だと記録パネルで「[object Object]年に殿堂入り」と表示され、ノートも同様に崩れていた）
    if(S.missions&&Array.isArray(S.missions.list)){ // ミッション要素も検証する（壊れた要素1つで missionAdd が例外になり、試合終了処理が結果モーダル前に止まっていた）
      const _mk=new Set(MISSION_POOL.map(x=>x.key));const _seenK=new Set();const okM=S.missions.list.every(m=>{if(!m||typeof m!=='object'||typeof m.key!=='string'||typeof m.label!=='string'||!(m.target>=1)||!isFinite(m.target))return false;if(!_mk.has(m.key)||_seenK.has(m.key))return false;_seenK.add(m.key);return true;}); // IMP39-4: ミッションの key は実在キーだけ・重複なしにする（未知 key は一生達成できずその日の枠が死に、重複も通っていた）
      if(!okM)S.missions=null;else S.missions.list.forEach(m=>{if(typeof m.target==='string'&&isFinite(m.target))m.target=Number(m.target);m.target=Math.max(1,Math.floor(m.target));if(typeof m.prog==='string'&&isFinite(m.prog))m.prog=Number(m.prog);if(typeof m.prog!=='number'||!(m.prog>=0)||!isFinite(m.prog))m.prog=0;else m.prog=Math.floor(m.prog);if(typeof m.reward==='string'&&isFinite(m.reward))m.reward=Number(m.reward);if(typeof m.reward!=='number'||!(m.reward>=0)||!isFinite(m.reward))m.reward=100;m.claimed=!!m.claimed;delete m._notified; /* IMP43-12: 達成通知の一時フラグは正規化で落とす */const _mp=MISSION_POOL.find(x=>x.key===m.key);if(_mp){m.label=_mp.label;m.reward=_mp.reward;m.target=_mp.target;if(m.prog>m.target)m.prog=m.target;}}); // IMP41-3: label/reward/target はプールの正規値へ寄せる（reward に上限がなく、復元セーブの reward:999999999 を1件受け取るだけでコインが上限到達する経済の穴があった。label の巨大文字列も正規化で消える） // IMP39-4: target/prog も整数化する。prog/target の数値文字列も数値へ直す（文字列のままだと missionAdd の加算が文字列連結になった）。reward も同様に正規化する
    }if(!Array.isArray(S.ach))S.ach=[];S.ach=[...new Set(S.ach.filter(a=>typeof a==='string'&&ACHS.some(x=>x.id===a)))]; // IMP39-5: 実績は実在IDだけに絞る（未知IDが残ると未達成なのに「3/12」と件数だけ水増しされた） // 実績IDは文字列だけ＋重複除去（壊れた要素や重複があると「実績 X / 12 達成」の件数が水増しされ、達成済み表示もずれた）
    if(!Array.isArray(S.champYear))S.champYear=[];S.champYear=[...new Set(S.champYear.map(y=>(typeof y==='string'&&isFinite(y))?Number(y):y).filter(y=>typeof y==='number'&&isFinite(y)&&y>=1).map(y=>Math.floor(y)).filter(y=>y<=(typeof S.year==='number'&&isFinite(S.year)?Math.floor(S.year):y)))].sort((a,b)=>a-b).slice(-200); // IMP40-4: 日本一の年は重複排除・未来年除去・昇順・最大200件にする（無制限だと記録パネルに巨大な1行が描画された） // 日本一の年も数値だけに絞る（文字列混入だと記録パネルの「○年目」列挙が崩れ、オブジェクトだと [object Object] になった）
    if(!isFinite(S.lastIdle)||!(S.lastIdle>0))S.lastIdle=Date.now();S.lastIdle=Math.min(Date.now(),Math.max(Date.now()-480*60000,S.lastIdle)); // IMP40-6: 未来の lastIdle は現在へ、過去は8時間分までへ丸める（未来値だと放置収入が永久に貯まらず受け取りからも回復不能だった。1970年値だと満額を再生産できた） // 文字列等の truthy な異常値も直す（従来は ! のみで、非数値だと放置収入が NaN になり受け取りで所持コイン自体が NaN 化していた）
    if(S.draftList!=null&&!Array.isArray(S.draftList))S.draftList=null; // ドラフト候補の固定保存（A4）
    if(Array.isArray(S.draftList)){S.draftList=S.draftList.filter(p=>p&&typeof p==='object');S.draftList.forEach(p=>{if(typeof p.name!=='string'||!p.name)p.name=pick(SURNAMES)+' '+pick(FIRSTNAMES);if(p.team!=null&&typeof p.team!=='string')delete p.team;if(!p.ss||typeof p.ss!=='object'||Array.isArray(p.ss))p.ss={ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,g:0,l:0,sv:0,pg:0};['ab','h','hr','rbi','sb','ip','k','er','w','g','l','sv','sbf','pg'].forEach(k=>{if(typeof p.ss[k]==='string'&&isFinite(p.ss[k]))p.ss[k]=Number(p.ss[k]);if(typeof p.ss[k]!=='number'||!(p.ss[k]>=0)||!isFinite(p.ss[k]))p.ss[k]=0;else p.ss[k]=Math.floor(p.ss[k]);});if(!p.career||typeof p.career!=='object')p.career={ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,l:0,sv:0,g:0,pg:0,seasons:0};['ab','h','hr','rbi','sb','sbf','ip','k','er','w','l','sv','g','pg','seasons'].forEach(k=>{if(typeof p.career[k]==='string'&&isFinite(p.career[k]))p.career[k]=Number(p.career[k]);if(typeof p.career[k]!=='number'||!(p.career[k]>=0)||!isFinite(p.career[k]))p.career[k]=0;else p.career[k]=Math.floor(p.career[k]);}); /* IMP39-6 */['meet','pow','run','def','vel','ctl','brk','sta'].forEach(k=>{if(!(p[k]>=0))p[k]=50;else p[k]=Math.min(99,Math.round(p[k]));});if(p.lv==null||!(p.lv>=1))p.lv=1;if(p.exp==null||!(p.exp>=0))p.exp=0;p.lv=Math.min(Math.floor(p.lv),999);p.exp=Math.min(Math.floor(p.exp),1000000);p.name=p.name.slice(0,40);if(p.ss.h>p.ss.ab)p.ss.h=p.ss.ab;if(p.ss.hr>p.ss.h)p.ss.hr=p.ss.h;if(p.career.h>p.career.ab)p.career.h=p.career.ab;if(p.career.hr>p.career.h)p.career.hr=p.career.h;if(!(p.age>=15&&p.age<=60))p.age=25; /* IMP39-6/7/8 */else p.age=Math.floor(p.age);if(p.form==null||isNaN(p.form))p.form=0;else p.form=clamp(Math.round(p.form),-2,2);if(p.inj==null||isNaN(p.inj)||p.inj<0)p.inj=0;else p.inj=Math.min(30,Math.floor(p.inj));if(!p.pos)p.pos=p.kind==='P'?'投手':'控え';if(!['B','P'].includes(p.kind))p.kind=(p.pos==='投手')?'P':'B';if(!['N','R','SR','SSR','LEGEND'].includes(p.rarity))p.rarity='N';if(p.no!=null){if(typeof p.no==='string'&&isFinite(p.no))p.no=Number(p.no);if(typeof p.no!=='number'||!(p.no>=0&&p.no<=99))delete p.no;else p.no=Math.floor(p.no);}if(p.skill!=null&&!(SKILLS.includes(p.skill)||p.skill==='二刀流'||p.skill==='お化けフォーク'))p.skill=null;if(!['捕手','一塁','二塁','三塁','遊撃','左翼','中堅','右翼','投手','DH','控え'].includes(p.pos))p.pos=p.kind==='P'?'投手':'控え';if(!['S','A','B','C'].includes(p.potential))p.potential='B';p.real=p.real===true;if(p.lastPitGame!=null&&!(typeof p.lastPitGame==='number'&&isFinite(p.lastPitGame)&&Math.floor(p.lastPitGame)===p.lastPitGame&&p.lastPitGame>=1&&p.lastPitGame<=999))delete p.lastPitGame;});if(S.draftList.length!==3)S.draftList=null;} // IMP38-1/2/4/5: ドラフト候補にも本体と同じ ss・年齢・調子・故障・実在・前回登板の正規化を適用する // ドラフト候補にも選手本体と同じ欠損修復をする（ss等を欠いた候補が破損/復元セーブで入ると playerCard の p.ss.g で落ちてドラフト画面が開けなかった）
    {const seenIds=new Set();let mxId=S.players.reduce((m,p)=>Math.max(m,(typeof p.id==='number'&&isFinite(p.id))?p.id:0),0); // 選手 id の重複・非数値を解消する（復元データ等で id が重なると成績・写真が id キーで混線するため、重複側へ新しい id を振り直す）
     S.players.forEach(p=>{if(typeof p.id!=='number'||!isFinite(p.id)||seenIds.has(p.id))p.id=++mxId;seenIds.add(p.id);});
     if(Array.isArray(S.draftList))S.draftList.forEach(p=>{if(!p||typeof p!=='object')return;if(typeof p.id!=='number'||!isFinite(p.id)||seenIds.has(p.id))p.id=++mxId;seenIds.add(p.id);if(p.id>mxId)mxId=p.id;});} // ドラフト候補の id も重複解消の対象にする（候補が在籍選手と同じ id のままだと、指名して加入した瞬間に同 id が2人になり成績・写真が混線した）
    {let _cb=0,_cp=0;S.players=S.players.filter(p=>{if(p.kind==='P'){_cp++;return _cp<=24;}_cb++;return _cb<=40;});} // IMP39-8: 選手数も枠＋余裕（打者40・投手24）で切る（復元セーブの500人で似顔絵キャンバス大量生成が固まっていた。通常の登録枠は打者32・投手16）
    uidC=1000+Math.max(S.players.reduce((m,p)=>Math.max(m,p.id||0),0),(S.draftList||[]).reduce((m,p)=>Math.max(m,(p&&p.id)||0),0))+ri(1,50);
    if(!S.photos||typeof S.photos!=='object'||Array.isArray(S.photos))S.photos={}; // 型が壊れている（文字列・配列）と、この後の id キー代入が strict モードで例外になりセーブ喪失に見えていた
    Object.keys(S.photos).forEach(k=>{const v=S.photos[k];if(typeof v!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(v)||v.length>4200000)delete S.photos[k];}); // IMP39-1: 写真は data URL（jpeg/png/webp）前提＋1件上限で検証する（未検証だと '"' を含む値で img src の属性を脱出でき、外部URLや巨大値も通っていた）
    {let _pt=0;Object.keys(S.photos).sort((a,b)=>S.photos[b].length-S.photos[a].length).forEach(k=>{_pt+=S.photos[k].length;if(_pt>4200000)delete S.photos[k];});} // IMP39-1: 合計も onPhotoFile の上限（4.2M文字）に揃え、大きい順に削る（恒常的なセーブ失敗を防ぐ） // 写真の値も文字列だけにする（オブジェクト値が混ざると photoOf がそのまま返し、似顔絵 img の src が「[object Object]」になって顔が壊れた）
    // 写真キーの id 化（D5）：在籍選手の名前キー写真を id キーへ移し、名前キーは殿堂表示用に残さない（同名新人への引き継ぎ防止）
    S.players.forEach(p=>{if(p.id!=null&&S.photos[p.name]&&!S.photos['id'+p.id]&&!(S.hof||[]).some(h=>h.name===p.name)){S.photos['id'+p.id]=S.photos[p.name];delete S.photos[p.name];}}); // 殿堂入り選手と同名の現役選手がいる場合、殿堂表示用の名前キー写真は移さない（移すと殿堂の顔が消え、無関係な現役選手が引退選手の写真を引き継いだ）
    if(!S.settings||typeof S.settings!=='object'||Array.isArray(S.settings))S.settings={se:1,crowd:1,mute:false};Object.keys(S.settings).forEach(k=>{if(!['se','crowd','speed','mute','vib','fx','telop','ads'].includes(k) /* IMP44: 広告表示設定 ads も既知サブキーに含める */)delete S.settings[k];}); // IMP41-7: settings の未知サブキーも落とす（IMP40-11 の掃除はトップレベルだけで、巨大な未知サブキーが毎回の保存に残り続けていた）
    Object.keys(S.photos||{}).forEach(k=>{if(!(/^id\d+$/.test(k)||k.length<=40))delete S.photos[k];}); // IMP41-7: 写真キーも id<数値> 形式か40文字以下の名前キーだけ残す（巨大キー名が無制限に通っていた）
    if(!(S.scoutPity>=0)||!isFinite(S.scoutPity))S.scoutPity=0;if(typeof S.scoutPity==='number')S.scoutPity=Math.min(30,Math.floor(S.scoutPity)); // IMP41-8: 天井カウントは 0〜30 へ丸める（上限がなく 1000000000 がスカウト画面に生値表示されていた。30到達分は次回抽選で消費される） // scoutPity も数値修復する（文字列だと天井カウントが文字列連結で壊れた）。小数も整数化する（「天井まであと 12.5 回」表示の防止）。settings の型も検証する（文字列だと S.settings.se=1 の代入が例外になっていた）
    S.players.forEach(p=>{if(p&&typeof p==='object')p.retired=false;});
    {let _heroes=0;S.players.forEach(p=>{if(p&&p.hero===true){_heroes++;if(_heroes>1)delete p.hero;}});if(_heroes===0){const _h0=S.players.find(p=>p&&p.name==='小林 タツ');if(_h0)_h0.hero=true;}} // IMP41-4: hero は最大1人へ丸め、誰にも無い旧セーブでは名前一致の最初の1人へ付ける（移行）
    S.players.forEach(p=>{if(p&&typeof p==='object'&&p.hero!==true)delete p.hero;});(S.draftList||[]).forEach(p=>{if(p&&typeof p==='object')delete p.hero;}); // IMP41-4: hero は boolean true 以外を落とす（候補側の混入も除く）(S.draftList||[]).forEach(p=>{if(p&&typeof p==='object')p.retired=false;});
    if(S.streak!=null&&(!S.streak||typeof S.streak!=='object'||!['W','L'].includes(S.streak.t)||!(S.streak.n>=1)||!isFinite(S.streak.n)))S.streak=null; // 連勝/連敗の形が壊れている旧セーブは捨てる（残すと試合終了時の n+1 が NaN 化して二度と直らなかった）
    if(S.streak)S.streak.n=Math.floor(S.streak.n); // 連勝数は整数に丸める（2.5 のような小数が残ると「2.5連勝中」と表示された）
    if(S.prevRankSnap!=null){if(!Array.isArray(S.prevRankSnap))delete S.prevRankSnap;else S.prevRankSnap=S.prevRankSnap.filter(n=>typeof n==='string');} // 前節順位スナップショットも検証する（文字列でない配列だと indexOf が常時 -1 で順位変動マークが二度と出なかった）
    if(S.idleAccrued==null)S.idleAccrued=0;if(typeof S.idleAccrued==='string'&&isFinite(S.idleAccrued))S.idleAccrued=Number(S.idleAccrued);if(typeof S.idleAccrued!=='number'||!(S.idleAccrued>=0)||!isFinite(S.idleAccrued))S.idleAccrued=0;else S.idleAccrued=Math.min(1000000,Math.floor(S.idleAccrued)); /* IMP42-3: 上限は合法最大（レート上限×480分≒86万）より少し上の 1,000,000 へ（99,999,999 のままだと復元→受け取り1回で全額注入になった） */ if(S.idleBankMins==null)S.idleBankMins=0;if(typeof S.idleBankMins==='string'&&isFinite(S.idleBankMins))S.idleBankMins=Number(S.idleBankMins);if(typeof S.idleBankMins!=='number'||!(S.idleBankMins>=0)||!isFinite(S.idleBankMins))S.idleBankMins=0;else S.idleBankMins=Math.min(480,S.idleBankMins); // IMP40-7: 放置収入の確定額・確定分の正規化
    _deferSave=true; /* IMP43-2: 精算（seasonEndProcess/offseasonStart）由来の save は、正規化（未知キー整理・nextOpp検証・settings正規化）が終わるまで遅延する。未修復スナップショットが正本になるのを防ぐ */
    if(S.matchLive){ // IMP40-3: 前回セッションで試合が終わらずに閉じられた形跡があれば、その試合を敗戦として精算する（リロードで負け試合を取り消せた）
      const ml=S.matchLive;delete S.matchLive;
      if(ml&&typeof ml==='object'&&['season','cs','js'].includes(ml.phase)&&ml.phase===S.phase&&ml.year===S.year&&(typeof ml.gameNo!=='number'||ml.gameNo===S.gameNo)){ // IMP41-2: gameNo も照合する（復元で持ち込まれた無関係な matchLive で敗戦が付いていた） // IMP42-13: phase は試合のある season/cs/js だけに絞る（draft 等の復元セーブで、試合をしていないのに敗戦＋連敗が付いていた）
        if(S.standings&&S.standings[0])S.standings[0].l++;
        if(S.career){S.career.games++;S.career.losses++;}
        S.streak=(S.streak&&S.streak.t==='L')?{t:'L',n:S.streak.n+1}:{t:'L',n:1};
        if(ml.phase==='season'){ // IMP41-2: 通常の finishMatch と揃え、相手の勝ち星と他球団のシミュも付ける（順位表の総勝数≠総敗数が恒常化していた）
          const oi=1+((S.gameNo-1)%CPU_TEAMS.length);if(S.standings[oi])S.standings[oi].w++;
          try{simOtherGames(oi);}catch(_){}
          S.gameNo++;
          if(S.gameNo>24){capStandings();try{seasonEndProcess();}catch(_){}} /* IMP43-3: 精算で加算された分も24戦枠へ戻してから CS進出を判定する */
        }else if(ml.phase==='cs'||ml.phase==='js'){ // IMP41-2: 短期決戦の途中終了は敗退としてオフシーズンへ進める（従来は敗戦記録だけで phase が残り、勝つまで無限に再挑戦できた）
          S.news.unshift(ml.phase==='cs'?'⚠ クライマックスは途中で終了したため敗退扱いになった。':'⚠ 日本シリーズは途中で終了したため敗退扱いになった。');
          try{offseasonStart();}catch(_){}
        }
        S.news.unshift('⚠ 前回の試合は途中で終了したため、敗戦として記録した。');
      }
    }
    {const _known=new Set(['year','gameNo','phase','coins','tp','fans','stadiumLv','players','standings','career','hof','ach','missions','lastIdle','news','rival','hrRace','settings','tutoDone','rulesSeen','scoutPity','champYear' /* IMP44: rulesSeen も既知キーに含める（未知キー掃除で消えると初回ガイドが毎回出る） */,'photos','nextOpp','streak','prevRankSnap','_sort','_rosterFilter','_rosterTab','_rosterQuery','lastSave','v2','idleAccrued','idleBankMins','matchLive','tutoBat','tutoDef','campYear','tradeYear','draftList','_fireworks','_night','_fireworksSpin']);Object.keys(S).forEach(k=>{if(!_known.has(k))delete S[k];});} // IMP40-11/20: 未知のトップレベルキーは落とす（復元で混入した巨大キーが毎回の保存に含まれ続け quota を圧迫していた。playoff 等のデッドキーもここで落ちる）
    if(S._sort!=null&&!['ovr','lv','age','hr','form','pos','season'].includes(S._sort))delete S._sort; // IMP35-1: 'season'（今季成績順）も正規値に含める // 並び替えキーの不正値は捨てる（残すと選手一覧のセレクト表示と実際の並びが食い違った）
    if(S._rosterFilter!=null&&!['all','LEGEND','SSR','SR','R','N','inj','real'].includes(S._rosterFilter))delete S._rosterFilter; // 絞り込みの不正値は捨てる（未知の値はレア度一致として扱われ全選手が空表示になり、select表示の「絞り込みなし」と食い違った）
    if(S._rosterTab!=null&&!['all','B','P'].includes(S._rosterTab))delete S._rosterTab; // タブの不正値は捨てる（残すと3ボタンとも未選択になり、空セクションの理由文も出なかった）
    if(S._rosterQuery!=null&&typeof S._rosterQuery!=='string')delete S._rosterQuery; // IMP38-18: 名前検索の文字列も検証する（非文字列だと includes 判定側が落ちた）
    if(S.nextOpp&&S.nextOpp.opp&&S.nextOpp.opp.reliever!=null){const rv=S.nextOpp.opp.reliever;if(!rv||typeof rv!=='object'||typeof rv.name!=='string'||!['vel','ctl','brk','sta'].every(k=>isFinite(rv[k])&&rv[k]>=0&&rv[k]<=99)||(rv.skill!=null&&!(SKILLS.includes(rv.skill)||rv.skill==='二刀流'||rv.skill==='お化けフォーク')))S.nextOpp.opp.reliever=null;} // IMP40-2: 控え投手も能力0〜99と特技リストで検証する（先発・打者だけ範囲があった） // IMP37-5: 次戦相手の控え投手も検証する（IMP36-3は打線・先発だけ見ており、壊れた reliever が残ると継投時に投手が文字列化して落ちた。控えなし扱いに倒す）
    if(S.nextOpp!=null){const no=S.nextOpp;const o=no&&no.opp;const okN=!!(no&&typeof no==='object'&&typeof no.key==='string'&&(typeof no.label==='string'&&/^(シーズン第\d+戦|クライマックス・ファイナル|日本シリーズ改め 世界一決定戦)$/.test(no.label))&&(no.oppDef==null||(typeof no.oppDef==='object'&&!Array.isArray(no.oppDef)&&typeof no.oppDef.name==='string'&&typeof no.oppDef.short==='string'&&typeof no.oppDef.color==='number'&&isFinite(no.oppDef.color)&&(no.oppDef.realTeam==null||typeof no.oppDef.realTeam==='string'))) /* IMP40-1/2 */&&o&&typeof o==='object'&&Array.isArray(o.batters)&&o.batters.length===9&&o.batters.every(b=>b&&typeof b==='object'&&typeof b.name==='string'&&(typeof b.id==='string'||(typeof b.id==='number'&&isFinite(b.id)))&&['meet','pow','run','def'].every(k=>isFinite(b[k])&&b[k]>=0&&b[k]<=99)&&['捕手','一塁','二塁','三塁','遊撃','左翼','中堅','右翼','投手','DH','控え'].includes(b.pos)&&(b.skill==null||SKILLS.includes(b.skill)||b.skill==='二刀流'||b.skill==='お化けフォーク'))&&typeof o.name==='string'&&typeof o.short==='string'&&(o.fieldAssign==null||(typeof o.fieldAssign==='object'&&!Array.isArray(o.fieldAssign)))&&o.pitcher&&typeof o.pitcher==='object'&&typeof o.pitcher.name==='string'&&(o.pitcher.skill==null||SKILLS.includes(o.pitcher.skill)||o.pitcher.skill==='二刀流'||o.pitcher.skill==='お化けフォーク')&&['vel','ctl','brk','sta'].every(k=>isFinite(o.pitcher[k])&&o.pitcher[k]>=0&&o.pitcher[k]<=99)&&(isFinite(o.str)&&o.str>=20&&o.str<=120)); /* IMP40-2: 総合力は生成範囲（20〜120）だけ通す（範囲なしだと報酬倍率が爆発した） */if(okN)_nextOppCache=no;else S.nextOpp=null;} // IMP38-3: 次戦相手の検証を打者の能力値・守備位置・特技、チーム名/略称、守備配置マップまで広げる（従来は名前だけで、壊れた能力値が試合中の打撃判定を NaN 化していた。1つでも欠けたらキャッシュを捨てて再生成に倒す） // IMP36-3: 次戦相手キャッシュは中身（打線9人の名前・先発の能力値・総合力）まで検証する（外形だけだと batters:[] 等が通って試合開始直後に例外になった） // 次戦相手の生成済みキャッシュを復元する（形が壊れていたら捨てて再生成に任せる）
    ['se','crowd'].forEach(k=>{if(typeof S.settings[k]==='string'&&S.settings[k].trim()!==''&&isFinite(S.settings[k]))S.settings[k]=Number(S.settings[k]);}); // 音量の数値文字列も数値へ直す（範囲チェックは文字列でも素通りするが、volMul の戻りが文字列になり音量計算が文字列連結側に倒れる経路があった）
    if(!(S.settings.se>=0&&S.settings.se<=1))S.settings.se=1;if(!(S.settings.crowd>=0&&S.settings.crowd<=1))S.settings.crowd=1;
    if(!(S.settings.speed>=1&&S.settings.speed<=3)||!isFinite(S.settings.speed))S.settings.speed=1;else S.settings.speed=Math.round(S.settings.speed);S.settings.mute=!!S.settings.mute;S.settings.vib=S.settings.vib!==false;S.tutoDone=S.tutoDone===true;S.tutoBat=S.tutoBat===true;S.tutoDef=S.tutoDef===true;S.rulesSeen=S.rulesSeen===true; /* IMP44 */ if(S.tutoBat&&S.tutoDef)S.tutoDone=true; // IMP41-1: tutoBat/tutoDef も tutoDone と同じ厳密な真偽正規化をする（IMP40-11の既知キー集合から tutoDef が漏れて load のたびに削除され、守備チュートリアルが出直し続け tutoDone も立たなかった） // IMP38-14: 振動設定も正規化する（未設定は ON 扱い、明示 false の時だけ OFF） // IMP37-4: チュートリアル済みフラグは boolean の true の時だけ済み扱いにする（!! 変換では文字列 'false' も truthy で true 化し、初回ガイドが二度と出なかった。本物でない値は「未済」に倒して出し直す）
    if(!S.v2){ // v2移行：順位表のチーム名を実在チームへ差し替え（勝敗は引き継ぐ）
      if(S.standings)CPU_TEAMS.forEach((t,i)=>{if(S.standings[i+1])S.standings[i+1].name=t.name;});
      S.v2=1;setTimeout(()=>save(),500);
    }
    _deferSave=false;if(_pendingSave){_pendingSave=false;save();} /* IMP43-2: 遅延していた保存を正規化済みの状態で1回だけ実行する */
    return true;}}catch(e){_deferSave=false;_pendingSave=false;return false;}
}

/* ---------- 効果音（WebAudio合成・自作） ---------- */
let AC=null;
function volMul(){if(!S||!S.settings)return 1;return S.settings.mute?0:(S.settings.se==null?1:S.settings.se);}
function crowdMul(){if(!S||!S.settings)return 1;return S.settings.mute?0:(S.settings.crowd==null?1:S.settings.crowd);}
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC;}
function tone(f,d,type,g,slide){if(volMul()<=0)return;const c=ac();if(!c)return;const o=c.createOscillator(),v=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,c.currentTime);if(slide)o.frequency.exponentialRampToValueAtTime(slide,c.currentTime+d);v.gain.setValueAtTime(Math.max(0.0001,(g||0.12)*volMul()),c.currentTime);v.gain.exponentialRampToValueAtTime(0.001,c.currentTime+d);o.connect(v).connect(c.destination);o.start();o.stop(c.currentTime+d);}
function noiseBurst(d,g,fq){if(volMul()<=0)return;const c=ac();if(!c)return;const len=c.sampleRate*d,buf=c.createBuffer(1,len,c.sampleRate),ch=buf.getChannelData(0);for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*(1-i/len);const src=c.createBufferSource();src.buffer=buf;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=fq||1200;const v=c.createGain();v.gain.value=(g||0.2)*volMul();src.connect(f).connect(v).connect(c.destination);src.start();}
function sfx(n){
  if(n==='bat'){noiseBurst(0.08,0.5,2500);tone(180,0.08,'square',0.15,60);}
  else if(n==='crack'){noiseBurst(0.05,0.7,3400);tone(150,0.06,'square',0.22,50);setTimeout(()=>noiseBurst(0.09,0.3,900),30);}
  else if(n==='hit'){tone(660,0.12,'sine',0.15);setTimeout(()=>tone(880,0.15,'sine',0.15),70);}
  else if(n==='hr'){[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,0.22,'triangle',0.18),i*90));noiseBurst(0.7,0.12,800);}
  else if(n==='cheer'){noiseBurst(0.6,0.16,900);}
  else if(n==='whiff'){noiseBurst(0.15,0.2,500);}
  else if(n==='catch'){tone(240,0.07,'sine',0.2,120);}
  else if(n==='coin'){tone(1320,0.07,'square',0.08);setTimeout(()=>tone(1760,0.12,'square',0.08),60);}
  else if(n==='ui'){noiseBurst(0.06,0.10,1800);}
  else if(n==='fanfare'){[392,523,659,784,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,0.24,'triangle',0.17),i*110));}
  else if(n==='charge'){[523,523,523,659,784,659].forEach((f,i)=>setTimeout(()=>tone(f,0.16,'square',0.07),i*120));}
  else if(n==='metal'){tone(2400,0.16,'triangle',0.12,1800);tone(3200,0.1,'sine',0.08);}
  else if(n==='level'){[440,554,659,880].forEach((f,i)=>setTimeout(()=>tone(f,0.18,'triangle',0.16),i*80));}
  else if(n==='out'){tone(196,0.2,'sawtooth',0.1,98);}
  else if(n==='gacha'){[392,494,587,784,988].forEach((f,i)=>setTimeout(()=>tone(f,0.16,'triangle',0.14),i*70));}
}
/* --- Androidネイティブ連携（アプリならでは） --- */
function reducedMotion(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}} // IMP38-14: 端末の「動きを減らす」判定（flash の IMP35-10 と同じ土俵を振動・バナー・花火にも広げる）
function vib(pat){if(S&&S.settings&&S.settings.vib===false)return;if(reducedMotion())return;try{if(window.NativeApp&&NativeApp.vibrate)NativeApp.vibrate(pat);else if(navigator.vibrate)navigator.vibrate(pat.split(',').map(Number));}catch(e){}}
function nativeShare(text){try{if(window.NativeApp&&NativeApp.share){NativeApp.share(text);return;}}catch(e){}
  if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>toast('結果をコピーした！')).catch(()=>{modal('📤 結果を共有','<div class="center">コピーできなかったので全文を表示するね。<br><textarea readonly rows="5" style="width:100%;margin-top:6px">'+text.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</textarea></div>',null,'閉じる');});
  else modal('📤 結果を共有','<div class="center">この環境ではコピーできないので全文を表示するね。<br><textarea readonly rows="5" style="width:100%;margin-top:6px">'+text.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</textarea></div>',null,'閉じる');}
window.onNativeBack=function(){ // 本体の戻るボタン：前面（モーダル z80）→パネル（z50）→ゲーム画面の順に閉じる（従来は逆順で、確認モーダルの裏のパネルが先に消えてモーダルが宙に残った）
  if(!$('modal').classList.contains('hidden')){
    if(modalBackSafe){$('modal').classList.add('hidden');modalCb=null;modalStack=[];modalBackSafe=false;if(typeof cancelMatchStart==='function')cancelMatchStart(true);return true;} // IMP42-4: ハードに閉じる経路では退避分も破棄する // 開始モーダルは「やめる」と同じ扱い（意図せず試合を始めない）
    closeModal();return true;}
  if(!$('screen-panel').classList.contains('hidden')){closePanel();sfx('ui');return true;}
  return false;};
function shareResult(){if(!M)return;const t='⚾ドリームペナント3D 結果⚾\n'+S.year+'年目 '+M.label+'\nドリームスターズ '+M.score.me+' - '+M.score.cpu+' '+M.opp.name+'\n本塁打'+M.teamHr+'本 / 安打'+M.teamHits+'本 / 奪三振'+M.teamK+'\n#ドリームペナント3D';nativeShare(t);}
function popupN(txt,color){const d=document.createElement('div');d.className='popup-n';d.textContent=txt;if(color)d.style.color=color;
  d.style.left=(38+Math.random()*24)+'%';d.style.top='30%';document.body.appendChild(d);setTimeout(()=>d.remove(),1300);}
function flash(){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;}catch(e){}const f=$('flash');f.style.opacity=0.85;setTimeout(()=>f.style.opacity=0,130);} // IMP35-10: 視差低減設定では画面全体の白フラッシュを出さない（CSSアニメーション側は既に止まるが、JS駆動のフラッシュだけ残っていた）
function toast(msg,ms){const t=$('toast');t.textContent=msg;t.classList.remove('hidden');clearTimeout(t._h);const dur=ms||clamp(2400+Math.max(0,msg.length-18)*110,2400,8000);t._h=setTimeout(()=>t.classList.add('hidden'),dur);} // 長いメッセージ（キャンプ結果等）は文字数に応じて表示時間を延ばす
function banner(msg,ms){if(typeof S!=='undefined'&&S&&S.settings&&S.settings.telop===false)return; /* IMP41-16: テロップOFF設定 */ const b=$('big-banner');b.textContent=msg;b.classList.remove('hidden');if(reducedMotion()){b.style.animation='none';clearTimeout(b._h);b._h=setTimeout(()=>b.classList.add('hidden'),ms||1700);return;}b.style.animation='none';void b.offsetWidth;b.style.animation='';clearTimeout(b._h);b._h=setTimeout(()=>b.classList.add('hidden'),ms||1700);} // IMP38-14: 動きを減らす設定ではバナーのアニメーションを付けず即時表示にする
function later(fn,ms){setTimeout(fn,Math.max(60,ms/speedMul));} // 試合の演出テンポは速度設定（×1/×2/×4）に連動させる（D9：待ち時間だけが実時間固定だった不整合）
let modalCb=null;
let modalStack=[]; // IMP42-4: 入れ子モーダル（結果モーダル→実況ログ等）で下のモーダルのコールバックが潰れないよう退避する
let modalReturnFocus=null,panelReturnFocus=null; // モーダル/パネルを閉じた時に呼び出し元へフォーカスを戻す（従来は閉じるたびにフォーカス位置が消えた）
let modalBackSafe=false; // trueの間は本体の戻る操作でコールバックを実行せず閉じるだけにする（A12：試合開始モーダル用）
function modal(title,html,cb,okLabel){sfx('ui');if(!$('modal').classList.contains('hidden')){modalStack.push({title:$('modal-title').innerHTML,html:$('modal-body').innerHTML,cb:modalCb,okLabel:$('btn-modal-ok').textContent,backSafe:modalBackSafe});if(modalStack.length>5)modalStack.splice(1,1); /* IMP43-1: 上限超過時は最下層（根元の遷移先cb）を捨てず、2枚目を間引く */} // IMP42-4: 既にモーダルが開いている時は現在のモーダルを退避してから開く（結果モーダルの showHome コールバックが実況ログ/共有モーダルに潰され、閉じた後にホームへ戻れなくなるソフトロックの解消）
  $('modal-title').innerHTML=title;$('modal-body').innerHTML=html;$('modal').classList.remove('hidden');modalCb=cb||null;modalBackSafe=false;modalReturnFocus=document.activeElement||null;$('btn-modal-ok').textContent=okLabel||'OK';const okB=$('btn-modal-ok');if(okB){try{okB.focus({preventScroll:true});}catch(e){try{okB.focus();}catch(e2){}}}} // OKボタンの文言を内容に合わせられるようにする（H15）。表示時に OK ボタンへ初期フォーカスを移す（キーボード/スイッチ操作で裏の要素にフォーカスが残らないように）
function closeModal(){$('modal').classList.add('hidden');modalBackSafe=false;if(modalReturnFocus&&document.contains(modalReturnFocus)){try{modalReturnFocus.focus({preventScroll:true});}catch(e){}}modalReturnFocus=null;if(modalCb){const c=modalCb;modalCb=null;c();}
  if(modalStack.length&&$('modal').classList.contains('hidden')){const st=modalStack.pop();$('modal-title').innerHTML=st.title;$('modal-body').innerHTML=st.html;$('btn-modal-ok').textContent=st.okLabel||'OK';modalCb=st.cb||null;modalBackSafe=!!st.backSafe;$('modal').classList.remove('hidden');} /* IMP43-1: コールバック実行後もスタックが残りモーダルが閉じたままなら下のモーダルを復帰させる（cb付きモーダルを重ねても下が消えない） */ // IMP42-4: コールバックの無い入れ子モーダルを閉じたら、下に退避していたモーダルを復帰させる（結果モーダルに戻れる）
}

/* ---------- ミッション ---------- */
const MISSION_POOL=[
 {key:'win',label:'試合に1勝する',target:1,reward:150},
 {key:'hit',label:'ヒットを5本打つ',target:5,reward:120},
 {key:'hr',label:'ホームランを1本打つ',target:1,reward:150},
 {key:'k',label:'三振を3つ奪う',target:3,reward:120},
 {key:'run',label:'1試合で3点以上取る',target:1,reward:130},
 {key:'train',label:'特訓を1回する',target:1,reward:80},
 {key:'scout',label:'スカウトを1回引く',target:1,reward:100},
 {key:'play',label:'試合を2試合する',target:2,reward:140},
];
function ensureMissions(){
  const tk=todayKey();
  if(!S.missions||S.missions.date!==tk){
    let seed=0;for(const c of tk)seed=(seed*31+c.charCodeAt(0))>>>0;
    const pool=MISSION_POOL.slice();const list=[];
    const off=seed%pool.length,step=[1,3,5,7][(seed>>3)%4];for(let i=0;i<3;i++){list.push(Object.assign({},pool[(off+i*step)%pool.length],{prog:0,claimed:false}));}
    S.missions={date:tk,list};save();
  }
}
function missionAdd(key,n){
  ensureMissions(); // 日付跨ぎ直後の加算は当日のリストへ入れる（従来は refreshHUD の ensure が走る前に昨日のリストへ加算され、直後の差し替えで進捗が消えた）
  if(!S.missions)return;let changed=false;
  S.missions.list.forEach(m=>{if(m&&m.key===key&&!m.claimed){const before=m.prog;m.prog=Math.min(m.target,m.prog+n);if(m.prog!==before)changed=true; // 進捗が1も変わらない加算（達成済み等）では全量 save を走らせない
    if(before<m.target&&m.prog>=m.target&&!m._notified){m._notified=true;try{if(window.NativeApp)NativeApp.notifyNow('🎯 ミッション達成！','「'+m.label+'」達成！ 報酬'+m.reward+'コインを受け取ろう');}catch(e){}}}});
  if(changed)touch(); // IMP39-14: 進捗の保存は呼び出し側の save／自動セーブに寄せる（従来は変更ごとに全量 save が走り、試合終了時は最大6連発で結果モーダルが引っかかった）
}

/* ---------- 実績 ---------- */
const ACHS=[
 {id:'w1',label:'初勝利',cond:()=>S.career.wins>=1,reward:100},
 {id:'w50',label:'通算50勝',cond:()=>S.career.wins>=50,reward:500},
 {id:'w200',label:'通算200勝（球団の誇り）',cond:()=>S.career.wins>=200,reward:2000},
 {id:'h100',label:'チーム通算100安打',cond:()=>S.career.hits>=100,reward:300},
 {id:'hr50',label:'チーム通算50本塁打',cond:()=>S.career.hr>=50,reward:500},
 {id:'k300',label:'チーム通算300奪三振',cond:()=>S.career.ks>=300,reward:500},
 {id:'t1',label:'リーグ優勝',cond:()=>S.career.titles>=1,reward:800},
 {id:'j1',label:'日本一',cond:()=>S.career.japan>=1,reward:1500},
 {id:'j5',label:'日本一 5回（黄金時代）',cond:()=>S.career.japan>=5,reward:5000},
 {id:'s10',label:'球団10年目に到達',cond:()=>S.year>=10,reward:1000},
 {id:'s30',label:'球団30年目（もはや歴史）',cond:()=>S.year>=30,reward:3000},
 {id:'st10',label:'球場を最大まで拡張',cond:()=>S.stadiumLv>=10,reward:1000},
];
function checkAch(){
  const got=[]; // 同時達成はトーストが上書きされて最後の1件しか見えなかった（H1）→まとめて1回で知らせる
  ACHS.forEach(a=>{if(!S.ach.includes(a.id)&&a.cond()){S.ach.push(a.id);addCoins(a.reward);got.push(a); /* IMP39-11 */}});
  if(got.length)touch(); // 付与した報酬・達成記録を dirty 扱いにする（従来は save() 直後に呼ばれる経路で変更が未保存のまま残り、落とし方次第で消えたり二重付与されたりした）
  if(got.length===1){toast('🏅 実績「'+got[0].label+'」達成！ +'+got[0].reward+'コイン');sfx('level');S.news.unshift('🏅 実績「'+got[0].label+'」達成！');}
  else if(got.length>1){toast('🏅 実績 '+got.length+'件同時達成！（'+got.map(a=>a.label).join('・')+'）合計 +'+got.reduce((s,a)=>s+a.reward,0)+'コイン',5200);sfx('level');S.news.unshift('🏅 実績 '+got.length+'件同時達成！（'+got.map(a=>a.label).join('・')+'）');}
  return got; // IMP36-4: 達成分を呼び出し側にも返す（結果モーダル内訳への表示用）
}
const ACH_PROG={'w1':[()=>S.career.wins,1],'w50':[()=>S.career.wins,50],'w200':[()=>S.career.wins,200],'h100':[()=>S.career.hits,100],'hr50':[()=>S.career.hr,50],'k300':[()=>S.career.ks,300],'t1':[()=>S.career.titles,1],'j1':[()=>S.career.japan,1],'j5':[()=>S.career.japan,5],'s10':[()=>S.year,10],'s30':[()=>S.year,30],'st10':[()=>S.stadiumLv,10]}; // 未達成実績の進捗（現在値取得関数と目標値）

/* ============================================================
   3D球場（Three.js / 全て自作プリミティブ構築）
   座標: ホーム z=+16, マウンド z=0, 外野 z=-方向
   ============================================================ */
let renderer,scene,camera,ballMesh,stadiumGroup,boardCanvas,boardCtx,boardTex;
let P3={fielders:[],runners:[null,null,null]};
let camMode='hub',camAngle=0,ballTrail=[];
let camManualMode=null,camManualUntil=0; // 手動カメラ切替の固定（20秒間、演出の follow だけは割り込み可）
const tweens=[];let slowmo=1,speedMul=1;
let freezeT=0,slowT=0,shakeAmp=0,fovPunch=0; // 打撃演出：ヒットストップ・打球スロー・シェイク・FOVパンチ
function addTween(dur,fn,done,ease,tag){tweens.push({t:0,dur,fn,done,ease:ease||(x=>x),tag:tag||null});}
function killTweens(tag){for(let i=tweens.length-1;i>=0;i--)if(tweens[i].tag===tag)tweens.splice(i,1);} // 特定の演出だけを止める（E5：全消しで無関係な演出が凍るのを防ぐ）
function stepTweens(dt){
  for(let i=tweens.length-1;i>=0;i--){const tw=tweens[i];tw.t+=dt*slowmo*speedMul*(freezeT>0?0.06:1)*(slowT>0?0.45:1);const p=clamp(tw.t/tw.dur,0,1);tw.fn(tw.ease(p));if(p>=1){tweens.splice(i,1);if(tw.done)tw.done();}}
}
function mat(c,r){return new THREE.MeshLambertMaterial({color:c,roughness:r==null?0.9:r});}
/* --- テクスチャ生成（全て自作プロシージャル） ---
   静的テクスチャはメモ化する：buildStadium はイニング交代・継投のたびに呼ばれるため、
   毎回 CanvasTexture を作り直すと GPU メモリを食い続けてしまう */
const _texCache={};
function cachedTex(key,make){if(_texCache[key])return _texCache[key];const t=make();_texCache[key]=t;return t;}
function makeGrassTex(){return cachedTex('grass',()=>{
  const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');
  x.fillStyle='#37a24b';x.fillRect(0,0,256,256);
  x.fillStyle='rgba(255,255,255,0.055)';x.fillRect(0,0,128,256);
  for(let i=0;i<2600;i++){x.fillStyle=Math.random()<0.5?'rgba(0,60,0,0.13)':'rgba(190,255,190,0.10)';x.fillRect(Math.random()*256,Math.random()*256,2,2);}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(7,7);return t;
});}
function makeNoiseTex(base,speck){return cachedTex('noise'+base+'_'+speck,()=>{
  const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');
  x.fillStyle=base;x.fillRect(0,0,128,128);x.fillStyle=speck;
  for(let i=0;i<900;i++){x.globalAlpha=Math.random()*0.25;x.fillRect(Math.random()*128,Math.random()*128,2,2);}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,4);return t;
});}
function makeSkyTex(night){return cachedTex(night?'skyNight':'skyDay',()=>{
  const cv=document.createElement('canvas');cv.width=64;cv.height=256;const x=cv.getContext('2d');
  const g=x.createLinearGradient(0,0,0,256);
  if(night){g.addColorStop(0,'#060f24');g.addColorStop(0.6,'#10294d');g.addColorStop(1,'#274b73');}
  else{g.addColorStop(0,'#3f8fd2');g.addColorStop(0.6,'#7ab8e8');g.addColorStop(1,'#cfe9fa');}
  x.fillStyle=g;x.fillRect(0,0,64,256);
  if(night){x.fillStyle='#fff';for(let i=0;i<70;i++){x.globalAlpha=Math.random()*0.9;x.fillRect(Math.random()*64,Math.random()*150,1.6,1.6);}}
  return new THREE.CanvasTexture(cv);
});}
function makeWindowTex(){return cachedTex('window',()=>{
  const cv=document.createElement('canvas');cv.width=64;cv.height=128;const x=cv.getContext('2d');
  x.fillStyle='#232c3c';x.fillRect(0,0,64,128);
  for(let r=0;r<10;r++)for(let c=0;c<5;c++){x.fillStyle=Math.random()<0.45?'rgba(255,214,120,0.95)':'rgba(140,170,210,0.35)';x.fillRect(6+c*12,8+r*12,7,7);}
  return new THREE.CanvasTexture(cv);
});}
function makeGlowTex(){return cachedTex('glow',()=>{
  const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');
  const g=x.createRadialGradient(64,64,2,64,64,62);g.addColorStop(0,'rgba(255,246,200,1)');g.addColorStop(0.4,'rgba(255,240,180,0.45)');g.addColorStop(1,'rgba(255,240,180,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(cv);
});}
function makeBallTex(){return cachedTex('ball',()=>{
  const cv=document.createElement('canvas');cv.width=128;cv.height=64;const x=cv.getContext('2d');
  x.fillStyle='#fdfdf8';x.fillRect(0,0,128,64);
  x.strokeStyle='#d63b3b';x.lineWidth=2.4;x.setLineDash([4,3]);
  x.beginPath();x.arc(32,32,26,0,7);x.stroke();x.beginPath();x.arc(96,32,26,0,7);x.stroke();
  return new THREE.CanvasTexture(cv);
});}
function makeDomeTex(){return cachedTex('dome',()=>{
  const cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d');
  x.fillStyle='#e8ecf0';x.fillRect(0,0,256,128);
  x.strokeStyle='rgba(90,110,130,0.55)';x.lineWidth=2;
  for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32,128);x.stroke();}
  for(let i=0;i<=4;i++){x.beginPath();x.moveTo(0,i*32);x.lineTo(256,i*32);x.stroke();}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(6,2);return t;
});}
function makeSignTex(txt){return cachedTex('sign'+txt,()=>{
  const cv=document.createElement('canvas');cv.width=96;cv.height=64;const x=cv.getContext('2d');
  x.fillStyle='#f4f6f8';x.fillRect(0,0,96,64);x.fillStyle='#12304f';x.font='800 34px sans-serif';x.textAlign='center';x.fillText(txt,48,42);
  x.font='800 15px sans-serif';x.fillText('m',78,58);
  return new THREE.CanvasTexture(cv);
});}
let crowdMeshes=[];
function box(w,h,d,c,x,y,z,parent){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);(parent||scene).add(m);return m;}
function cyl(rt,rb,h,c,x,y,z,parent,seg){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||12),mat(c));m.position.set(x,y,z);(parent||scene).add(m);return m;}

const _jerseyCache={};
function jerseyTexture(color,number){
  const key=color+'_'+number;if(_jerseyCache[key])return _jerseyCache[key];
  const cv=document.createElement('canvas');cv.width=128;cv.height=128;const x=cv.getContext('2d');
  x.fillStyle='#'+color.toString(16).padStart(6,'0');x.fillRect(0,0,128,128);
  x.fillStyle='rgba(255,255,255,0.16)';for(let i=0;i<5;i++)x.fillRect(12+i*26,0,3,128); // ピンストライプ風
  x.fillStyle='#ffffff';x.fillRect(58,0,12,128); // 前立て
  x.font='800 62px sans-serif';x.textAlign='center';x.lineWidth=6;x.strokeStyle='rgba(0,0,0,0.45)';
  x.strokeText(number,64,88);x.fillText(number,64,88);
  const t=new THREE.CanvasTexture(cv);_jerseyCache[key]=t;return t;
}
/* ===== 外部3Dモデル（選手：Quaternius CC0／球場："Ballpark" by Poly by Google, CC-BY 3.0, via Poly Pizza） ===== */
const EXT={players:{},stadium:null,ready:false,failed:false,noPlayers:false};
function preloadExtModels(){
  if(!window.THREE||!THREE.GLTFLoader){EXT.failed=true;return;}
  const loader=new THREE.GLTFLoader();
  // 低スペック端末（タッチ端末かつCPUコア2以下 or メモリ2GB以下）は選手GLBを読み込まず自作モデルで軽量化する（球場・テクスチャは通常どおり読み込む）
  const lowSpec=matchMedia('(pointer:coarse)').matches&&((navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2)||(navigator.deviceMemory&&navigator.deviceMemory<=2));
  if(lowSpec)EXT.noPlayers=true;
  const keys=['casual','farmer','worker','adventurer','suit','hoodie','punk'];let pending=keys.length+1;
  // 外部テクスチャ（ambientCG・CC0）：芝と土。読み込みは非同期で、球場再構築のたびに差し替わる（失敗時は自作プロシージャルにフォールバック）
  const tl=new THREE.TextureLoader();
  tl.load('textures/grass.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(9,9);EXT.grassTex=t;if(scene&&(!M||M.finished))buildStadium();},undefined,()=>{});
  tl.load('textures/dirt.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);EXT.dirtTex=t;},undefined,()=>{});
  const done=()=>{if(--pending<=0){EXT.ready=true;if(scene&&(!M||M.finished))buildStadium();}}; // 読み込み完了後にホーム画面の球場も差し替える
  setTimeout(()=>{if(!EXT.ready){EXT.ready=true;EXT.timedOut=true;if(scene&&(!M||M.finished))buildStadium();}},15000); // 読込がハングするファイルがあると pending が永遠に残り外部モデルが一生有効にならなかったため、15秒で揃った分だけで ready にする
  keys.forEach(k=>{if(lowSpec){done();return;}loader.load('models/player-'+k+'.glb',g=>{EXT.players[k]={scene:g.scene,animations:g.animations};done();},undefined,()=>{done();});});
  loader.load('models/ballpark-a.glb',g=>{EXT.stadium=g.scene;done();},undefined,()=>{done();});
}
function glbPlay(g,name,once){
  const u=g.userData,acts=u.acts;if(!acts)return;
  const a=acts[name]||acts.Idle;if(!a)return;
  if(once){a.reset();a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.fadeIn(0.05);a.play();u.onceUntil=performance.now()/1000+a.getClip().duration*0.92;if(u.curAct&&u.curAct!==a)u.curAct.fadeOut(0.08);u.curAct=a;return;}
  if(u.curAct===a)return;
  a.reset();a.setLoop(THREE.LoopRepeat,Infinity);a.fadeIn(0.15);a.play();
  if(u.curAct)u.curAct.fadeOut(0.15);
  u.curAct=a;
}
function glbUpdate(g,dt){
  const u=g.userData;if(!u.mixer)return;
  if(u.inMotion)return; // 投球モーション中はボーンを手動制御するためミキサーを止める
  u.mixer.update(dt);
  if(performance.now()/1000<(u.onceUntil||0))return;
  glbPlay(g,u.running?'Run':'Idle');
}
function makePlayer(color,accent,isBatter,person){
  person=person||{name:'選手'+ri(1,999)};
  if(EXT.ready&&!EXT.noPlayers){const g=makePlayerGLB(color,accent,isBatter,person);if(g)return g;}
  return makePlayerPrimitive(color,accent,isBatter,person);
}
function makePlayerGLB(color,accent,isBatter,person){
  const keys=Object.keys(EXT.players);if(!keys.length)return null;
  const ap=appearanceOf(person);
  const key=keys[Math.abs(nameHash(person.name||''))%keys.length];
  const tpl=EXT.players[key];
  let root;
  try{root=THREE.SkeletonUtils.clone(tpl.scene);}catch(e){return null;}
  const g=new THREE.Group();g.add(root);
  const bb=new THREE.Box3().setFromObject(root);const h=bb.max.y-bb.min.y;
  if(h>0.1){const s=1.9/h;root.scale.setScalar(s);root.position.y-=bb.min.y*s;}
  const skinCol=new THREE.Color(SKIN_TONES[ap.skin]),hairCol=new THREE.Color(ap.hairColor);
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=true;o.frustumCulled=false;
    if(/Backpack/i.test(o.name)){o.visible=false;return;}
    const wasArr=Array.isArray(o.material);const mats=wasArr?o.material:[o.material];const nm=o.name;
    const out=mats.map(m=>{const c=m.clone();const mn=c.name||'';
      if(mn==='Skin')c.color.copy(skinCol);
      else if(mn==='Skin_Darker'){c.color.copy(skinCol);c.color.multiplyScalar(0.82);}
      else if(mn==='Hair'||mn==='Moustache'||mn==='Eyebrows')c.color.copy(hairCol);
      else if(mn==='Eye'||mn==='Red'){}
      else if(/Head/.test(nm))c.color.set(color);        // 帽子・ヘルメット等の頭パーツはチーム色
      else if(/Legs|Pants/.test(nm))c.color.set(0xf4f6f8); // ズボンは白（ユニフォーム化）
      else if(/Feet/.test(nm))c.color.set(0x23252b);       // スパイクは黒
      else if(/Body/.test(nm))c.color.set(color);          // 上半身＝ジャージ色
      return c;});
    o.material=wasArr?out:out[0];
  });
  const headBone=root.getObjectByName('Head');
  const wristR=root.getObjectByName('WristR'),wristL=root.getObjectByName('WristL'); // ※threeのGLTFLoaderはボーン名の「.」を除去する
  // ※ボーンのワールドスケールは約100（Blenderのcm変換）なので、装着物は逆スケールで打ち消す
  root.updateMatrixWorld(true);
  function attach(bone,mesh,x,y,z){if(!bone)return mesh;const sv=new THREE.Vector3();bone.getWorldScale(sv);const k=sv.x||1;mesh.scale.multiplyScalar(1/k);mesh.position.set(x/k,y/k,z/k);bone.add(mesh);return mesh;}
  function attachMesh(bone,geo,material,x,y,z){geo.userData.ownGeo=true;const m=new THREE.Mesh(geo,material);return attach(bone,m,x,y,z);} // 装着物の geometry は選手ごとに新規作成する固有物なので印を付ける（dispose 時にテンプレート共有 geometry と区別するため）
  const hasHat=(key==='farmer'||key==='worker'||key==='punk'||key==='hoodie'); // 元々帽子・フード・特徴的な髪型を持つモデルは二重に被せない（チーム色に染まる）
  if(headBone){ // 帽子・ヘルメット・似せ要素を頭ボーンへ（頭ボーン原点は首元、頭の中心は約+0.10上）
    if(isBatter&&!hasHat)attachMesh(headBone,new THREE.SphereGeometry(0.17,14,10,0,Math.PI*2,0,Math.PI*0.5),mat(accent),0,0.115,0);
    else if(!isBatter&&ap.capStyle<3&&!hasHat){attachMesh(headBone,new THREE.SphereGeometry(0.165,14,10,0,Math.PI*2,0,Math.PI*0.5),mat(color),0,0.115,0);attachMesh(headBone,new THREE.BoxGeometry(0.19,0.025,0.13),mat(color),0,0.11,0.135);}
    if(ap.hairStyle===4&&ap.capStyle>=3&&!isBatter&&!hasHat)attachMesh(headBone,new THREE.BoxGeometry(0.04,0.1,0.18),mat(parseInt(ap.hairColor.slice(1),16)),0,0.20,0); // モヒカン
    if(ap.beardType===1||ap.beardType===2)attachMesh(headBone,new THREE.PlaneGeometry(0.13,0.075),new THREE.MeshBasicMaterial({color:0x2a1c10,transparent:true,opacity:0.75}),0,0.035,0.10);
    if(ap.glasses&&!isBatter)attachMesh(headBone,new THREE.BoxGeometry(0.19,0.028,0.016),mat(0x14161c),0,0.105,0.10); // 眼鏡
  }
  if(isBatter&&wristR){const bat=attachMesh(wristR,new THREE.CylinderGeometry(0.02,0.028,0.86,8),mat(0x9c6b30),0,0.1,0.05);bat.rotation.x=1.2;g.userData.bat=bat;}
  if(!isBatter&&wristL){const glove=attachMesh(wristL,new THREE.BoxGeometry(0.15,0.17,0.07),mat(0x8a5a2a),0,-0.03,0.03);glove.rotation.x=0.4;}
  const mixer=new THREE.AnimationMixer(root);const acts={};
  (tpl.animations||[]).forEach(a=>{acts[a.name.split('|').pop()]=mixer.clipAction(a);});
  g.userData.glb=true;g.userData.mixer=mixer;g.userData.acts=acts;g.userData.curAct=null;g.userData.onceUntil=0;
  if(!isBatter){ // 投球モーション等が使うボーン（打者は構え揺れと競合するため付けない）
    g.userData.armR=root.getObjectByName('UpperArmR');g.userData.armL=root.getObjectByName('UpperArmL');
    g.userData.legL=root.getObjectByName('UpperLegL');g.userData.shinL=root.getObjectByName('LowerLegL');
  }
  g.userData.person=person;
  glbPlay(g,'Idle');
  allPlayers3D.push(g);
  return g;
}
function makePlayerPrimitive(color,accent,isBatter,person){
  // リアル寄り人体モデル（自作）：脚ピボット・腕ピボット・顔テクスチャ・背番号ジャージ
  person=person||{name:'選手'+ri(1,999)};
  const ap=appearanceOf(person), skin=parseInt(SKIN_TONES[ap.skin].slice(1),16);
  const g=new THREE.Group();
  // 脚（股関節ピボットで走りアニメ可能に）
  function leg(side){ // 2関節の脚：太もも＋膝ピボット＋すね（走ると膝が曲がる）
    const piv=new THREE.Group();piv.position.set(0.11*side,0.70,0);g.add(piv);
    box(0.145,0.36,0.155,0xf4f6f8,0,-0.17,0,piv); // 太もも
    const knee=new THREE.Group();knee.position.set(0,-0.35,0);piv.add(knee);
    box(0.125,0.32,0.13,0xf4f6f8,0,-0.15,0,knee); // すね
    box(0.15,0.055,0.165,accent,0,-0.05,0,knee); // ストッキングのライン
    box(0.135,0.07,0.27,0x22242a,0,-0.315,0.045,knee); // スパイク
    piv.userData.shin=knee;
    return piv;
  }
  const legL=leg(-1),legR=leg(1);
  // 胴（ジャージ：背番号テクスチャ）
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.20,0.24,0.64,14),new THREE.MeshLambertMaterial({map:jerseyTexture(color,ap.number)}));
  torso.position.set(0,1.0,0);g.add(torso);
  box(0.34,0.1,0.2,0xf4f6f8,0,0.70,0,g); // 腰
  box(0.35,0.035,0.21,0x2a2d33,0,0.755,0,g); // ベルト
  // 腕（肩ピボット）
  function arm(side,isBatArm){
    const piv=new THREE.Group();piv.position.set(0.29*side,1.28,0);g.add(piv);
    box(0.12,0.3,0.12,color,0,-0.13,0,piv); // 袖
    box(0.125,0.05,0.125,accent,0,-0.275,0,piv); // 袖口のライン
    box(0.10,0.3,0.10,skin,0,-0.4,0,piv);   // 前腕・肌
    const hand=new THREE.Mesh(new THREE.SphereGeometry(0.06,8,8),mat(skin));hand.position.set(0,-0.56,0);piv.add(hand);
    piv.rotation.z=side*0.16;
    return piv;
  }
  const armL=arm(-1),armR=arm(1);
  if(!isBatter){const glove=box(0.17,0.19,0.08,0x8a5a2a,0,-0.58,0.03,armL);glove.rotation.x=0.4;} // グラブ
  // 頭（顔テクスチャ＋髪/キャップ/ヘルメット）
  const headG=new THREE.Group();headG.position.set(0,1.52,0);g.add(headG);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.165,16,14),mat(skin));head.scale.set(0.92,1.08,0.98);headG.add(head);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(0.27,0.27),new THREE.MeshBasicMaterial({map:drawFaceTexture(person),transparent:true}));
  face.position.set(0,-0.01,0.152);headG.add(face);
  if(isBatter){ // バッティングヘルメット
    const helm=new THREE.Mesh(new THREE.SphereGeometry(0.185,14,10,0,Math.PI*2,0,Math.PI*0.55),mat(accent));helm.position.y=0.03;headG.add(helm);
    box(0.16,0.12,0.03,accent,-0.14,-0.03,0.1,headG); // 耳当て
  }else if(ap.capStyle<3){
    const cap=new THREE.Mesh(new THREE.SphereGeometry(0.175,14,10,0,Math.PI*2,0,Math.PI*0.5),mat(color));cap.position.y=0.025;headG.add(cap);
    box(0.24,0.03,0.16,color,0,0.03,0.2,headG); // つば
  }else{
    const hair=new THREE.Mesh(new THREE.SphereGeometry(0.172,14,10,0,Math.PI*2,0,Math.PI*0.45),mat(parseInt(ap.hairColor.slice(1),16)));hair.position.y=0.03;headG.add(hair);
  }
  // 3Dの似せ要素：モヒカン/長髪/髭/眼鏡
  const hairCol3=parseInt(ap.hairColor.slice(1),16);
  if(ap.hairStyle===4&&ap.capStyle>=3&&!isBatter)box(0.05,0.12,0.22,hairCol3,0,0.22,0,headG); // モヒカン
  if(ap.hairStyle===2)box(0.26,0.3,0.06,hairCol3,0,-0.06,-0.15,headG); // 長髪（後ろ）
  if(ap.beardType===1||ap.beardType===2){const bd=new THREE.Mesh(new THREE.PlaneGeometry(0.17,0.1),new THREE.MeshBasicMaterial({color:0x2a1c10,transparent:true,opacity:0.75}));bd.position.set(0,-0.105,0.148);headG.add(bd);}
  if(ap.glasses&&!isBatter)box(0.24,0.035,0.02,0x14161c,0,0.01,0.155,headG); // 眼鏡
  if(isBatter){
    const bat=cyl(0.024,0.034,0.86,0x9c6b30,0,-0.62,0.12,armR);bat.rotation.x=1.15;
    armR.rotation.z=-0.5;armR.rotation.x=-0.7;armL.rotation.x=-0.5;
    g.userData.bat=bat;
  }
  g.scale.setScalar(1.12);
  g.traverse(o=>{if(o.isMesh&&!(o.material&&o.material.isMeshBasicMaterial))o.castShadow=true;});
  g.userData.armL=armL;g.userData.armR=armR;g.userData.legL=legL;g.userData.legR=legR;g.userData.shinL=legL.userData.shin;g.userData.shinR=legR.userData.shin;g.userData.head=headG;g.userData.person=person;
  allPlayers3D.push(g);
  return g;
}
let allPlayers3D=[];
const BASE_POS={pitcher:[0,0,0],catcher:[0,0,18.2],'1B':[10.5,0,5.5],'2B':[5.5,0,-4.5],SS:[-5.5,0,-4.5],'3B':[-10.5,0,5.5],LF:[-17,0,-19],CF:[0,0,-24],RF:[17,0,-19],batter:[1.15,0,16.2],onDeck:[-2.6,0,17.5]};

function buildStadium(){
  if(typeof THREE==='undefined'||!scene)return; // 3Dライブラリの読み込みに失敗した時は球場構築を飛ばす（起動全体が無言で止まらないように）
  if(stadiumGroup){scene.remove(stadiumGroup);stadiumGroup.traverse(o=>{if(o.userData&&o.userData.extShared)return;if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{for(const k in m){const v=m[k];if(v&&v.isTexture&&!Object.values(_texCache).includes(v)&&v!==EXT.grassTex&&v!==EXT.dirtTex)v.dispose();}m.dispose();});}});}// GPUリーク防止（dispose後の再アップロードは three が自動で行う）。外部球場モデル（EXT.stadium clone）の共有 geometry/material と EXT テクスチャは破棄しない（選手GLB側と同じ扱い。破棄すると球場全体の再アップロードが毎回発生した）
  stadiumGroup=new THREE.Group();scene.add(stadiumGroup);
  const lv=S.stadiumLv, night=S._night||false;
  const useExt=!!(EXT.ready&&EXT.stadium); // 外部球場モデル（Ballpark）が使える時はスタンド等を置き換える
  scene.background=makeSkyTex(night);
  // ナイターは空だけでなく照明・霧も夜に寄せる（B4）
  if(scene.userData.sun)scene.userData.sun.intensity=night?0.5:1.05;
  if(scene.userData.hemi)scene.userData.hemi.intensity=night?0.2:0.5;
  if(scene.userData.amb)scene.userData.amb.intensity=night?0.13:0.32;
  if(scene.fog)scene.fog.color.set(night?0x0d2138:0x9fc8e8);
  crowdMeshes=[];
  const srnd=(()=>{let t=(9871+S.stadiumLv*131)>>>0;return()=>{t+=0x6D2B79F5;let r=Math.imul(t^t>>>15,1|t);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296;};})();const srf=(a,b)=>a+srnd()*(b-a); // 景色（街並み・雲・観客ドット）の配置は球場Lv由来の決定的乱数で決める（従来は再構築のたびに rf() で引き直し、イニング交代や継投のたびに街並みが入れ替わった）
  if(useExt){const bp=EXT.stadium.clone();bp.traverse(o=>{o.userData.extShared=true;if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});bp.rotation.y=Math.PI/2;bp.scale.set(2.34,2.0,2.0);bp.position.set(0,-2.16,-5.3);stadiumGroup.add(bp);} // ※モデルのフィールド面は自前y=1.07にあるため、その面が自フィールドの少し下(y≈-0.02)に来るよう沈める
  // グラウンド（芝テクスチャ）
  const gtex=EXT.grassTex||makeGrassTex();gtex.center.set(0.5,0.5);gtex.rotation=((S.gameNo||1)%2)*Math.PI/2;
  const grass=new THREE.Mesh(new THREE.CircleGeometry(46,40),new THREE.MeshLambertMaterial({map:gtex,color:night?0x8fa88f:0xffffff}));grass.rotation.x=-Math.PI/2;grass.position.z=-4;grass.receiveShadow=true;stadiumGroup.add(grass);
  // 球場の外の街並みと雲（周りの景色）
  const winTex=makeWindowTex();
  for(let i=0;i<26;i++){const a=(i/26)*Math.PI*2+srf(-0.06,0.06);const r=srf(76,102);const h=srf(9,30),w=srf(9,17);
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),new THREE.MeshLambertMaterial({map:winTex,color:night?0x8a97ad:0xb9c6d6}));
    b.position.set(Math.sin(a)*r,h/2-1,-4+Math.cos(a)*r);stadiumGroup.add(b);}
  const glowTexC=makeGlowTex();
  for(let i=0;i<5;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexC,color:0xffffff,transparent:true,opacity:night?0.25:0.75,depthWrite:false}));
    sp.position.set(srf(-70,70),srf(30,44),srf(-80,-30));sp.scale.set(srf(20,30),srf(6,9),1);stadiumGroup.add(sp);}
  // 福岡タワー（三角柱）と博多湾の海（ドームの名物景色）
  const tower=new THREE.Mesh(new THREE.CylinderGeometry(2.0,4.4,54,3),new THREE.MeshLambertMaterial({map:winTex,color:0xaebfd4}));
  tower.position.set(60,26,-74);stadiumGroup.add(tower);
  cyl(0.12,0.3,9,0x8a97ad,60,56,-74,stadiumGroup,6);
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(280,64),mat(0x2a6db0));sea.rotation.x=-Math.PI/2;sea.position.set(0,-0.18,-98);stadiumGroup.add(sea);
  // 芝のストライプ（外野に縦帯・自作）
  for(let i=-2;i<=2;i++){const s=box(9.4,0.02,27,i%2?0x2f9445:0x3cab54,i*9.5,0.012,-19,stadiumGroup);}
  // 内野：みずほPayPayドーム式の人工芝（内野も芝、土は塁周りのピットだけ）
  const dirtTex=EXT.dirtTex||makeNoiseTex('#b5804a','#8a5a2a');
  const turfTex=makeNoiseTex('#2f9e4f','#257a3c');
  const dirt=new THREE.Mesh(new THREE.CircleGeometry(13.5,4),new THREE.MeshLambertMaterial({map:turfTex}));dirt.rotation.x=-Math.PI/2;dirt.rotation.z=Math.PI/4;dirt.position.set(0,0.02,5.5);dirt.scale.set(1,1.25,1);dirt.receiveShadow=true;stadiumGroup.add(dirt);
  [[11,5],[0,-6],[-11,5]].forEach(b=>{const pit=new THREE.Mesh(new THREE.CircleGeometry(1.35,16),new THREE.MeshLambertMaterial({map:dirtTex}));pit.rotation.x=-Math.PI/2;pit.position.set(b[0],0.028,b[1]);pit.receiveShadow=true;stadiumGroup.add(pit);});
  const homeDirt=new THREE.Mesh(new THREE.CircleGeometry(2.2,20),new THREE.MeshLambertMaterial({map:dirtTex}));homeDirt.rotation.x=-Math.PI/2;homeDirt.position.set(0,0.03,16.4);homeDirt.receiveShadow=true;stadiumGroup.add(homeDirt);
  const mound=cyl(1.6,1.7,0.25,0xc08a52,0,0.05,0,stadiumGroup,20);mound.material=new THREE.MeshLambertMaterial({map:dirtTex}); // マウンド
  // 塁
  [[11,5],[0,-6],[-11,5]].forEach(b=>box(0.55,0.09,0.55,0xffffff,b[0],0.06,b[1],stadiumGroup));
  box(0.7,0.06,0.5,0xffffff,0,0.05,16.4,stadiumGroup); // ホーム
  // ファウルライン
  const lineMat=mat(0xffffff);
  [[1,0],[-1,0]].forEach(s=>{const l=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.02,34),lineMat);l.position.set(s[0]*8.2,0.03,0.5);l.rotation.y=s[0]*0.245;stadiumGroup.add(l);});
  // 外野フェンス（広告色）: ホームを中心に外野方向へ円弧配置（外部球場の時はその壁を使う）
  const fenceCols=[0x1858a8,0xe8722a,0x1858a8,0x2e9e4f,0x1858a8,0xd63b3b,0x1858a8];
  for(let i=0;i<(useExt?0:15);i++){const a=-1.12+i*0.16;const fx=Math.sin(a)*34, fz=-4-Math.cos(a)*34;
    const f=box(7.4,1.5+(lv>=6?0.7:0),0.3,fenceCols[i%fenceCols.length],fx,0.8,fz,stadiumGroup);f.rotation.y=a;
    if(i%5===2){const distTxt=i<5?'100':i<10?'122':'100';const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.25),new THREE.MeshBasicMaterial({map:makeSignTex(distTxt)}));
      sign.position.set(Math.sin(a)*33.6,1.75,-4-Math.cos(a)*33.6);sign.rotation.y=a+Math.PI;stadiumGroup.add(sign);}}
  // LEDリボンビジョン（流れる応援メッセージ）
  if(!useExt){const rt=cachedTex('ribbon'+lv,()=>{const rc=document.createElement('canvas');rc.width=1024;rc.height=36;const rx2=rc.getContext('2d');
   rx2.fillStyle='#0a1430';rx2.fillRect(0,0,1024,36);rx2.fillStyle='#ffd94d';rx2.font='800 24px sans-serif';rx2.textAlign='left';
   rx2.fillText('★ ドリームスターズ がんばれ！ ★ '+STADIUM_NAMES[lv-1]+' ★',10,26); // リボンの文言も球場名に連動（B3：低LvでPayPayドーム看板を出さない）
   const t2=new THREE.CanvasTexture(rc);t2.wrapS=THREE.RepeatWrapping;return t2;});window._ribbonTex=rt;
   for(let i=0;i<5;i++){const a=-0.9+i*0.45;const rp=new THREE.Mesh(new THREE.PlaneGeometry(15,0.85),new THREE.MeshBasicMaterial({map:rt}));
     rp.position.set(Math.sin(a)*36.8,3.1,-4-Math.cos(a)*36.8);rp.rotation.y=a+Math.PI;stadiumGroup.add(rp);}}
  // ホームランテラス（PayPayドーム名物：左右中間の低い柵＋黄色い手すり）
  if(!useExt)[-0.84,0.84].forEach(c=>{for(let i=0;i<4;i++){const a=c+(i-1.5)*0.088;
    const f=box(3.3,0.85,0.25,0x24403a,Math.sin(a)*30.6,0.45,-4-Math.cos(a)*30.6,stadiumGroup);f.rotation.y=a;
    const rail=cyl(0.05,0.05,3.3,0xf7c500,Math.sin(a)*30.6,0.98,-4-Math.cos(a)*30.6,stadiumGroup,6);rail.rotation.z=Math.PI/2;rail.rotation.y=-a;}});
  // スタンド（Lvで大きく育つ）: 外野円弧に段々で配置（外部球場の時はモデル側のスタンドを使う）
  const tiers=useExt?0:clamp(1+Math.floor(lv/2),1,6);
  for(let t=0;t<tiers;t++){
    const r=39+t*3.4, h=1.1+t*2.2;
    for(let i=0;i<15;i++){const a=-1.12+i*0.16;
      const seat=box(r*0.168+0.8,2.4,3.9,t%2?0x7e97b8:0x9db4d6,Math.sin(a)*r,h,-4-Math.cos(a)*r,stadiumGroup);seat.rotation.y=a;}
    // 観客ドット（最上段）
    if(t===tiers-1){for(let i=0;i<46+lv*9;i++){const a=srf(-1.12,1.12);const rr=r+srf(-0.7,0.7);
      const dot=box(0.34,0.4,0.34,[0xffd94d,0xffffff,0xff8a8a,0x8ac8ff,0xffe0b3][Math.floor(srnd()*5)],Math.sin(a)*rr,h+1.25,-4-Math.cos(a)*rr,stadiumGroup);dot.userData.y0=h+1.25;crowdMeshes.push(dot);}}
  }
  // バックネット裏スタンド（ホーム後方）
  if(!useExt){for(let t=0;t<clamp(1+Math.floor(lv/3),1,4);t++){box(30,2,2,0x6d88aa,0,1+t*2.1,28+t*2.6,stadiumGroup);}
  const btt=clamp(1+Math.floor(lv/3),1,4)-1;
  for(let i=0;i<20+lv*4;i++){const dot=box(0.34,0.4,0.34,[0xffd94d,0xffffff,0xff8a8a,0x8ac8ff][Math.floor(srnd()*4)],srf(-14,14),2.2+btt*2.1,28+btt*2.6,stadiumGroup);dot.userData.y0=dot.position.y;crowdMeshes.push(dot);}}
  if(night&&lv>=2&&!useExt){const vg=new THREE.Sprite(new THREE.SpriteMaterial({map:makeGlowTex(),color:0xffe9a0,transparent:true,opacity:0.30,depthWrite:false}));vg.position.set(0,6.4,-39.5);vg.scale.set(30,13,1);stadiumGroup.add(vg);}
  // 照明塔（Lv3〜、夜は点灯）
  if(lv>=3&&!useExt){[[-30,-26],[30,-26],[-32,16],[32,16]].forEach(p=>{
    cyl(0.25,0.35,13,0x555f6e,p[0],6.5,p[1],stadiumGroup,8);
    box(3.4,1.8,0.4,0x333c48,p[0],13.4,p[1],stadiumGroup);
    if(night){const sm=new THREE.MeshBasicMaterial({color:0xfff6c8});for(let ix=-1;ix<=1;ix++)for(let iy=0;iy<2;iy++){const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,8),sm);bulb.position.set(p[0]+ix*1.1,13.1+iy*0.7,p[1]);stadiumGroup.add(bulb);}
      const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:makeGlowTex(),transparent:true,opacity:0.85,depthWrite:false}));glow.position.set(p[0],13.4,p[1]);glow.scale.set(11,7,1);stadiumGroup.add(glow);}
  });}
  // ホークスビジョン（大型ビジョン：黄枠＋黒画面）※外部球場の時はモデル側のボード位置（左中間）に合わせる
  if(lv>=2){
    const bw=useExt?10.5:(lv>=4?17:12), bh=useExt?4.6:(lv>=4?7:5);
    const bx=useExt?-3.9:0, by=useExt?8.8:6.4, bz=useExt?-34.2:-38.7, bry=0;
    const frame=box(bw+(useExt?2.2:1),bh+(useExt?3.2:1),0.5,0xf7c500,bx,by,bz,stadiumGroup);frame.rotation.y=bry;
    const back=box(bw+(useExt?1.2:0),bh+(useExt?2.2:0),0.55,0x0a0a0c,bx,by,bz,stadiumGroup);back.rotation.y=bry;
    boardCanvas=document.createElement('canvas');boardCanvas.width=640;boardCanvas.height=256;boardCtx=boardCanvas.getContext('2d');
    boardTex=new THREE.CanvasTexture(boardCanvas);
    const bp=new THREE.Mesh(new THREE.PlaneGeometry(bw-0.5,bh-0.5),new THREE.MeshBasicMaterial({map:boardTex}));
    bp.position.set(bx-Math.sin(bry)*-0.3,by,bz+Math.cos(bry)*0.3);bp.rotation.y=bry;stadiumGroup.add(bp);drawBoard(STADIUM_NAMES[lv-1],lv>=5?'HAWKS VISION':'がんばれドリームスターズ'); // ビジョンの文言も球場名・Lvに連動（B3）
  }
  // みずほPayPayドームの開閉式屋根（Lv3〜）：昼はオープン、夜はクローズ＋天井照明
  if(lv>=3&&!useExt){
    const open=!night;
    const geo=open?new THREE.SphereGeometry(56,26,10,0,Math.PI*2,0,Math.PI/4.4):new THREE.SphereGeometry(56,26,12,0,Math.PI*2,0,Math.PI/2.1);
    const dome=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:makeDomeTex(),transparent:true,opacity:open?0.55:0.45,side:THREE.DoubleSide,depthWrite:false}));
    dome.position.set(0,open?7:0,open?-20:-4);stadiumGroup.add(dome);
    for(let i=0;i<3;i++){const rib=new THREE.Mesh(new THREE.TorusGeometry(52,0.24,6,36,Math.PI),mat(0xc3ccd4));
      rib.position.set(0,0.5,-4);rib.rotation.y=i*Math.PI/3;stadiumGroup.add(rib);}
    if(night){for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const lamp=box(1.4,0.3,0.6,0xfff2b0,Math.cos(a)*26,24,-4+Math.sin(a)*26,stadiumGroup);}}
  }
  // ウォーニングトラック＆ファウルポール＆ダッグアウト＆バックネット（実在感の追加）
  const wt=new THREE.Mesh(new THREE.RingGeometry(33.2,37.6,40),mat(0xa8743f));wt.rotation.x=-Math.PI/2;wt.position.set(0,0.015,-4);stadiumGroup.add(wt);
  if(!useExt)[-1.12,1.12].forEach(a=>{const px=Math.sin(a)*34,pz=-4-Math.cos(a)*34;cyl(0.09,0.09,7.5,0xffd21f,px,3.75,pz,stadiumGroup,8);box(0.7,0.5,0.06,0xffd21f,px+(a<0?-0.4:0.4),6.8,pz,stadiumGroup);});
  box(2,0.7,7,0x46685a,18.5,0.35,11,stadiumGroup);box(2,0.7,7,0x46685a,-18.5,0.35,11,stadiumGroup);
  const net=new THREE.Mesh(new THREE.PlaneGeometry(13,3.6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.16,side:THREE.DoubleSide}));net.position.set(0,1.8,21.5);stadiumGroup.add(net);
  // ダグアウトの控え選手とブルペン（脇役の生活感）
  // buildStadium が短時間に連続で呼ばれても控え選手が二重生成されないようトークンで世代管理する
  const benchGen=(window._benchGen=(window._benchGen||0)+1);
  setTimeout(()=>{ if(!scene||window._benchGen!==benchGen)return;
    [-18.5,18.5].forEach((dx,side)=>{for(let i=0;i<3;i++){const bp2=makePlayer(side===0?0x1858e0:((M&&M.oppDef)?M.oppDef.color:0xd63b3b),0x333333,false,{name:'控え'+i});bp2.scale.setScalar(0.95);bp2.position.set(dx,0.1,8.5+i*2.2);bp2.rotation.y=side===0?Math.PI/2:-Math.PI/2;scene.add(bp2);(P3.bench=P3.bench||[]).push(bp2);}});
    if(!useExt)[-29,29].forEach(bx=>{cyl(1.3,1.4,0.22,0xc08a52,bx,0.03,-26,stadiumGroup,14);const bp3=makePlayer(0x1858e0,0x1858e0,false,{name:'ブルペン投手'});bp3.position.set(bx,0.2,-26);scene.add(bp3);(P3.bench=P3.bench||[]).push(bp3);});
  },50);
  // 選手配置
  P3.fielders.forEach(f=>{scene.remove(f);disposePlayerMesh(f);});P3.fielders=[];(P3.bench||[]).forEach(f=>{scene.remove(f);disposePlayerMesh(f);});P3.bench=[];
  if(P3.batter){scene.remove(P3.batter);disposePlayerMesh(P3.batter);}
  allPlayers3D=[];
  const myCol=0x1858e0, cpuCol=(M&&M.oppDef)?M.oppDef.color:0xd63b3b;
  const defCol = (M&&M.half==='top')? myCol: cpuCol; // 守備側の色
  const posList=['pitcher','catcher','1B','2B','SS','3B','LF','CF','RF'];
  const POS_JP={catcher:'捕手','1B':'一塁','2B':'二塁','SS':'遊撃','3B':'三塁',LF:'左翼',CF:'中堅',RF:'右翼'};
  posList.forEach((pos,i)=>{let person;
    if(pos==='pitcher'&&M)person=(M.half==='top'?M.starter:M.opp.pitcher);
    else if(M&&M.half==='top'&&M.fieldAssign&&POS_JP[pos])person=M.lineup.find(x=>M.fieldAssign[x.id]===POS_JP[pos])||{name:pos+'自軍'}; // 自軍守備は割り当てた実選手をその位置に立たせる（C2）
    else if(M&&M.half!=='top'&&M.opp&&M.opp.fieldAssign&&POS_JP[pos])person=M.opp.batters.find(x=>M.opp.fieldAssign[x.id]===POS_JP[pos])||{name:pos+(M.oppDef?M.oppDef.short:'相手'),team:M.oppDef?M.oppDef.realTeam:''};
    else person={name:pos+(M&&M.half!=='top'?(M.oppDef?M.oppDef.short:'相手'):'自軍'),team:M&&M.half!=='top'?(M.oppDef?M.oppDef.realTeam:''):''};
    if(pos!=='pitcher'&&M&&M.half==='top'&&M.starter&&person&&typeof person.id==='number'&&person.id===M.starter.id)person={name:pos+'自軍'}; // 二刀流の先発（または打線の野手が継投で登板中）は守備位置に二重に立てない
    const pm=makePlayer(defCol,defCol,false,person);pm.userData.isFielder=true;const bp=BASE_POS[pos];pm.position.set(bp[0],bp[1],bp[2]);if(pos==='pitcher')pm.position.y=0.22;pm.userData.home=new THREE.Vector3(bp[0],pos==='pitcher'?0.22:bp[1],bp[2]);if(pos==='catcher'){pm.scale.y=0.8;pm.position.y=-0.14;pm.userData.home.y=-0.14;}pm.lookAt(0,0,16);scene.add(pm);P3.fielders.push(pm);if(pos==='pitcher')P3.pitcher=pm;if(pos==='catcher')P3.catcher=pm;});
  const batCol=(M&&M.half==='top')? cpuCol: myCol;
  const batPerson=M?(M.half==='top'?curCpuBatter():curMyBatter()):{name:'打者'};
  P3.batter=makePlayer(batCol,batCol,true,batPerson);P3.batter.position.set(BASE_POS.batter[0],BASE_POS.batter[1],BASE_POS.batter[2]);P3.batter.rotation.y=Math.PI;scene.add(P3.batter);
  // ストライクゾーン枠と捕手のミット目標（投球中だけ表示）
  if(P3.zoneFrame){scene.remove(P3.zoneFrame);disposeObj3D(P3.zoneFrame);}
  if(P3.targetRing){scene.remove(P3.targetRing);disposeObj3D(P3.targetRing);}
  if(P3.ump){scene.remove(P3.ump);disposePlayerMesh(P3.ump);}if(P3.deck){scene.remove(P3.deck);disposePlayerMesh(P3.deck);} // 再構築のたびに重なって増えるリークを防ぐ。球審・次打者は選手1体分なので disposePlayerMesh で、ゾーン枠・照準リングは disposeObj3D で GPU リソースまで解放する
  const zf=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.15,1.2,0.06)),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.4}));
  zf.position.set(0,1.22,16.35);zf.visible=false;scene.add(zf);P3.zoneFrame=zf;
  const tr=new THREE.Mesh(new THREE.RingGeometry(0.13,0.19,20),new THREE.MeshBasicMaterial({color:0xffd94d,transparent:true,opacity:0.55,side:THREE.DoubleSide}));
  tr.position.set(0,1.2,16.3);tr.visible=false;scene.add(tr);P3.targetRing=tr;
  // 球審と次打者（実在感）
  const ump=makePlayer(0x232a36,0x232a36,false,{name:'球審'});ump.position.set(-0.4,0,19.4);ump.rotation.y=Math.PI;scene.add(ump);P3.ump=ump;
  const deck=makePlayer(batCol,batCol,true,M?(M.half==='top'?M.opp.batters[(M.ci+1)%M.opp.batters.length]:M.lineup[(M.li+1)%M.lineup.length]):{name:'次打者'});
  deck.position.set(BASE_POS.onDeck[0],0,BASE_POS.onDeck[2]);deck.rotation.y=Math.PI*0.8;scene.add(deck);P3.deck=deck;
  updateRunners3D();
  if(!ballMesh){ballMesh=new THREE.Mesh(new THREE.SphereGeometry(0.145,12,10),new THREE.MeshLambertMaterial({map:makeBallTex()}));ballMesh.castShadow=true;scene.add(ballMesh);} // ボールは作り直さず使い回す（位置リセットのみ）
  ballMesh.position.set(0,1.3,0);ballMesh.visible=false;
}
let _boardLast='',_boardLastTex=null; // ビジョン描画のメモ：表示内容とテクスチャが同じなら再描画・再アップロードを省く
function drawBoard(l1,l2){
  if(!boardCtx)return;const sig=l1+'\n'+l2;if(sig===_boardLast&&boardTex===_boardLastTex)return;_boardLast=sig;_boardLastTex=boardTex; // updateSB は試合中に頻繁に呼ばれるため、内容が変わらない回は 640×256 キャンバスの再描画と GPU 再アップロードを丸ごと省く（球場再構築でテクスチャが作り直された場合は描き直す）
  const c=boardCtx,W=boardCanvas.width,H=boardCanvas.height;
  const grd=c.createLinearGradient(0,0,0,H);grd.addColorStop(0,'#0c1e3a');grd.addColorStop(1,'#04080f');c.fillStyle=grd;c.fillRect(0,0,W,H);
  c.fillStyle='#f7c500';c.fillRect(0,0,W,44);
  c.fillStyle='#0a1830';c.font='800 27px sans-serif';c.textAlign='center';c.fillText('⚾ DREAM PENNANT 3D ⚾',W/2,32);
  c.fillStyle='rgba(87,168,248,.85)';c.fillRect(0,44,W,3);
  c.fillStyle='#ffd94d';c.font='800 '+(l1.length>10?44:56)+'px sans-serif';c.fillText(l1,W/2,128);
  c.fillStyle='#ffffff';c.font='800 38px sans-serif';c.fillText(l2,W/2,196);
  c.fillStyle='#f7c500';c.fillRect(0,H-14,W,14);
  if(boardTex)boardTex.needsUpdate=true;
}
function disposePlayerMesh(g){ // 選手3Dモデルの GPU リソース解放（球場側は再構築時に dispose していたが選手側は scene.remove だけで、イニング交代・継投・走者交代のたびに geometry/material が溜まっていた。テクスチャは共有キャッシュ側で生き続けるので対象外。three は必要時に自動で再アップロードする）
  if(!g)return;const isGlb=!!g.userData.glb; // GLB選手の geometry はテンプレート（EXT.players）と共有されるため破棄しない（破棄すると次の選手生成で全 GLB geometry の再アップロードが発生する）。material は clone 済みで固有なので破棄する
  g.traverse(o=>{if(o.isMesh){if(o.geometry&&(!isGlb||(o.geometry.userData&&o.geometry.userData.ownGeo)))o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m)m.dispose();});}}); // GLB でも装着物（ownGeo 印付き）の geometry は固有物なので破棄する（従来は共有保護で一律に残し、選手差し替えのたびにリークしていた）
}
function disposeObj3D(o){ // 一時エフェクト・枠類の GPU リソース解放ヘルパー。Sprite の geometry は three 共有なので material のみ、メッシュ/ラインは geometry+material を破棄する。テクスチャは共有キャッシュ（makeGlowTex・_texCache）側で生き続けるので破棄対象にしない
  if(!o)return;o.traverse(n=>{if(n.isSprite){if(n.material)n.material.dispose();}
    else if(n.isMesh||n.isLine){if(n.geometry)n.geometry.dispose();(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{if(m)m.dispose();});}});
}
function updateRunners3D(){
  if(!scene)return; // 3D読み込み失敗時は走者メッシュ自体が無いので何もしない（試合進行はDOM側で続く）
  P3.runners.forEach(r=>{if(r){scene.remove(r);disposePlayerMesh(r);allPlayers3D=allPlayers3D.filter(g=>g!==r);}});P3.runners=[null,null,null]; // 配列からも除去（リーク防止）
  if(!M)return;
  const col=(M.half==='top')?((M.oppDef)?M.oppDef.color:0xd63b3b):0x1858e0;
  const pos=[[11,5],[0,-6],[-11,5]];
  M.bases.forEach((b,i)=>{if(b){const person=(M.half==='bottom'&&typeof b==='number')?(S.players.find(p=>p.id===b)||{name:'走者'}):(M.half==='top'&&typeof b==='string'&&M.opp)?(M.opp.batters.find(p=>p.id===b)||{name:'走者'+i+(M.oppDef?M.oppDef.short:''),team:M.oppDef?M.oppDef.realTeam:''}):{name:'走者'+i+(M.oppDef?M.oppDef.short:''),team:M.oppDef?M.oppDef.realTeam:''}; // 相手の走者も本人の顔・名前で立たせる（塁上にIDが残るようになったため）
    const pm=makePlayer(col,col,false,person);pm.userData.running=false;pm.position.set(pos[i][0]-0.5,0,pos[i][1]+0.5);scene.add(pm);P3.runners[i]=pm;}}); // 塁上の走者は待機モーションにする（従来は running 立てっぱなしで、塁に止まっている全員がその場で走り続けていた）
}
function setCam(mode){if(camManualMode&&performance.now()<camManualUntil&&mode!==camManualMode&&mode!=='follow'&&mode!=='hub')return;camMode=mode; // hub（ホームの球場視点）は手動ロックの対象外にする（試合中にカメラを触って20秒以内に試合が終わると、ホームに戻っても固定カメラのままだった）
  const camNames={bat:'打撃',pitch:'投球',outfield:'外野',follow:'追従',hub:'球場'};const cb2=$('btn-cam');if(cb2&&camNames[mode])cb2.textContent='📷 '+camNames[mode];} // ボタンラベルを実際の視点に同期する（B7）
function updateCamera(dt){
  camAngle+=dt*(S._fireworksSpin?0.05:0.12);
  if(window._ribbonTex)window._ribbonTex.offset.x-=dt*0.04;
  if(camMode==='hub'){const r=34;camera.position.set(Math.sin(camAngle)*r,15,6+Math.cos(camAngle)*r);camera.lookAt(0,1,-2);}
  else if(camMode==='bat'){camera.position.set(1.8,2.6,23.5);camera.lookAt(0,1.1,-4);}
  else if(camMode==='pitch'){camera.position.set(3.4,3.2,-7.5);camera.lookAt(0,1.1,15);}
  else if(camMode==='outfield'){camera.position.set(0,20,-34);camera.lookAt(0,0,10);}
  else if(camMode==='follow'&&ballMesh){camera.position.lerp(new THREE.Vector3(ballMesh.position.x*0.7,7,ballMesh.position.z+13),0.12);camera.lookAt(ballMesh.position);}
  if(shakeAmp>0.003){camera.position.x+=rf(-1,1)*shakeAmp;camera.position.y+=rf(-1,1)*shakeAmp*0.7;}
  const nf=55-fovPunch*8;if(Math.abs(camera.fov-nf)>0.05){camera.fov=nf;camera.updateProjectionMatrix();}
}
let ballTrailLine=null,trailPts=[];
function updateTrail(){ // 打球トレイル：頭が明るく尾が消えるグラデーション（加算合成）
  if(!ballTrailLine)return;const n=trailPts.length,posA=ballTrailLine.geometry.attributes.position,colA=ballTrailLine.geometry.attributes.color;
  for(let i=0;i<26;i++){const p=trailPts[Math.min(i,Math.max(0,n-1))];if(p){posA.setXYZ(i,p.x,p.y,p.z);}const f=n>1?Math.pow(i/(n-1),1.7):0;colA.setXYZ(i,f,f,f);}
  ballTrailLine.geometry.setDrawRange(0,n);posA.needsUpdate=true;colA.needsUpdate=true;}
function initGL(){
  const cv=$('gl');
  renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
  const coarsePtr=matchMedia('(pointer:coarse)').matches; // スマホ/タブレット等のタッチ端末では描画解像度と影を抑えて負荷を下げる
  renderer.setPixelRatio(Math.min(devicePixelRatio,coarsePtr?1.5:2));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.fog=new THREE.Fog(0x9fc8e8,70,150);
  camera=new THREE.PerspectiveCamera(55,1,0.1,320);
  const light=new THREE.DirectionalLight(0xffffff,1.05);light.position.set(24,38,16);
  light.castShadow=true;light.shadow.mapSize.set(coarsePtr?1024:2048,coarsePtr?1024:2048);
  light.shadow.camera.left=-46;light.shadow.camera.right=46;light.shadow.camera.top=46;light.shadow.camera.bottom=-46;light.shadow.camera.far=110;light.shadow.bias=-0.0006;
  scene.add(light);scene.userData.sun=light;
  const hemi=new THREE.HemisphereLight(0xcfe8ff,0x3a6b35,0.5);scene.add(hemi);scene.userData.hemi=hemi;
  const amb=new THREE.AmbientLight(0xffffff,0.32);scene.add(amb);scene.userData.amb=amb;
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(26*3),3));tg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(26*3),3));
  ballTrailLine=new THREE.Line(tg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.95,blending:THREE.AdditiveBlending,depthWrite:false}));
  ballTrailLine.frustumCulled=false;scene.add(ballTrailLine);
  function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
  addEventListener('resize',resize);resize();
  let last=performance.now(),frameAcc=0,frameN=0,qualityStage=0; // frameAcc は品質判定用にクランプ前の実フレーム時間を積む（従来は 0.05 に丸めた dt の平均だったため、平均>0.05 の1段目条件に永遠に届かなかった）
  (function loop(now){requestAnimationFrame(loop);const rawDt=Math.max(0.0005,(now-last)/1000);const dt=Math.min(0.05,rawDt);last=now;stepTweens(dt);if(freezeT>0)freezeT-=dt;if(slowT>0)slowT-=dt;if(shakeAmp>0)shakeAmp=Math.max(0,shakeAmp-dt*1.5);if(fovPunch>0)fovPunch=Math.max(0,fovPunch-dt*3.0);tickMeter(now);
    frameAcc+=rawDt;frameN++;
    if(qualityStage===0&&frameN>110){qualityStage=1;const qa1=frameAcc/Math.max(1,frameN);frameAcc=0;frameN=0;if(qa1>0.05){renderer.setPixelRatio(1.25);renderer.shadowMap.enabled=false;if(scene.userData.sun)scene.userData.sun.castShadow=false;}} // 低速端末は早めに解像度と影を落として軽く（1段目）
    else if(qualityStage===1&&frameN>150){qualityStage=2;if(frameAcc/Math.max(1,frameN)>0.045&&renderer.shadowMap.enabled){renderer.shadowMap.enabled=false;if(scene.userData.sun)scene.userData.sun.castShadow=false;}} // 2段目：影だけ切る
    if(ballMesh){if(ballMesh.visible){trailPts.push(ballMesh.position.clone());if(trailPts.length>26)trailPts.shift();updateTrail();}
      else if(trailPts.length){trailPts=[];updateTrail();}}
    const t=now*0.001;
    for(let i=0;i<allPlayers3D.length;i++){const g=allPlayers3D[i];if(!g.parent)continue;const u=g.userData;
      if(u.glb){glbUpdate(g,dt);continue;} // 外部モデルはアニメーションクリップで動かす
      if(u.running&&u.legL){const ph=t*13+i*2.1,s=Math.sin(ph);u.legL.rotation.x=s*0.6;u.legR.rotation.x=-s*0.6;u.armL.rotation.x=-s*0.35;u.armR.rotation.x=s*0.35;
        if(u.shinL){u.shinL.rotation.x=-Math.max(0,Math.sin(ph-0.8))*0.95;u.shinR.rotation.x=-Math.max(0,-Math.sin(ph-0.8))*0.95;}} // 膝の屈曲
      else if(u.isFielder&&u.armL&&!u.inMotion){u.armL.rotation.x=Math.sin(t*1.7+i*1.9)*0.06;} // 投球モーション中は左腕も tween が動かすので、待機の微振りで上書きしない（GLB側は glbUpdate が inMotion で止まるのと揃える）
      if(u.head)u.head.position.y=1.52+Math.sin(t*1.8+i*1.37)*0.011; // 呼吸：頭と体がわずかに上下する
      if(!u.running&&!u.inMotion){if(u.homeY==null)u.homeY=g.position.y;g.position.y=u.homeY+Math.sin(t*1.8+i*1.37)*0.008;}} // 呼吸は配置時の高さ（投手のマウンド0.22・捕手の沈み込み-0.14・控え0.1等）への加算にする（従来は絶対値で上書きし、待機中の投手がマウンドに埋まって見えた）
    if(crowdMeshes.length&&performance.now()>(window._crowdHold||0)){const ct=now*0.001;for(let ci=0;ci<crowdMeshes.length;ci++){const d=crowdMeshes[ci];d.position.y=d.userData.y0+Math.sin(ct*2.1+ci*0.55)*0.045;}} // 観客のざわめき
    if(P3.batter&&P3.batter.userData.armR&&M&&!M.finished&&!M.ballLive)P3.batter.userData.armR.rotation.z=-0.5+Math.sin(t*3.1)*0.08; // バットの揺れ（構え）
    updateCamera(dt);renderer.render(scene,camera);})(last);
}

/* ============================================================
   ホーム画面・パネル群
   ============================================================ */
const STADIUM_NAMES=['草野球場','町営球場','みずほPayPayドーム（仮）','みずほPayPayドーム（屋根つき）','みずほPayPayドーム','みずほPayPayドーム（HC付き）','みずほPayPayドーム（満員仕様）','みずほPayPayドーム（完全体）','みずほPayPayドーム（聖地）','みずほPayPayドーム（伝説）'];
function stadiumCost(lv){return lv*lv*260+lv*300;}
function idleRatePerMin(){return S.stadiumLv*3+Math.floor(S.fans/600)+S.players.filter(p=>p.rarity==='SSR'||p.rarity==='LEGEND').length*2;}
function settleIdle(){ // IMP40-7: レートが変わる操作の前に、現レートで経過分を確定額へ積む（従来は受け取り時点のレートで全期間が計算され、拡張後に受け取ると過去分まで高いレートで払われた）
  if(!(S.lastIdle>0))return;const now=Date.now();const mins=Math.max(0,(now-S.lastIdle)/60000);if(mins<0.05)return;
  const bankM=(typeof S.idleBankMins==='number'&&isFinite(S.idleBankMins))?S.idleBankMins:0;const room=Math.max(0,480-bankM);const eff=Math.min(mins,room);
  const amt=Math.floor(eff*idleRatePerMin());S.idleAccrued=Math.min(1000000,((typeof S.idleAccrued==='number'&&isFinite(S.idleAccrued))?S.idleAccrued:0)+Math.max(0,amt)); /* IMP42-3: settleIdle 側のキャップも load と揃える */ S.idleBankMins=bankM+eff;S.lastIdle=now;}
function idleAmount(){const bankM=(typeof S.idleBankMins==='number'&&isFinite(S.idleBankMins))?S.idleBankMins:0;const room=Math.max(0,480-bankM);const mins=clamp((Date.now()-S.lastIdle)/60000,0,room);const a=((typeof S.idleAccrued==='number'&&isFinite(S.idleAccrued))?S.idleAccrued:0)+Math.floor(mins*idleRatePerMin());return (isFinite(a)&&a>0)?Math.min(1000000,Math.floor(a)):0;} // IMP40-7: 確定額（旧レート）＋現レート分の合算にする // IMP42-3: 表示・受け取り額にも同じ上限を掛ける（banked+未確定の合計でも合法最大は約86万） // 端末の時計が巻き戻る等で lastIdle が未来になると放置収入がマイナス表示になっていたため、下限0でもクランプする。lastIdle が非数値で mins が NaN になっても 0 に倒す（NaN のまま受け取ると所持コインが NaN 化するため）
function myRank(){
  const arr=S.standings.map((t,i)=>({i,w:t.w,l:t.l,d:t.d,rate:t.w+t.l? t.w/(t.w+t.l):0})).sort((a,b)=>b.rate-a.rate||b.w-a.w);
  return arr.findIndex(x=>x.i===0)+1;
}
function nextMatchLabel(){
  if(S.phase==='cs')return '🔥 クライマックス ファイナル！';
  if(S.phase==='js')return '👑 日本シリーズ 一発勝負！';
  if(S.phase==='draft')return '🌱 新シーズン準備（ドラフト）';
  if(S.phase==='off')return '📅 シーズン終了処理へ';
  const opp=CPU_TEAMS[(S.gameNo-1)%CPU_TEAMS.length];
  return '第'+S.gameNo+'戦 vs '+opp.name;
}
function refreshHUD(){
  ensureMissions(); // 日付跨ぎ直後の試合完了でも当日のミッションに進捗が入る（H2：従来は起動時・試合開始時しか更新されなかった）
  $('hud-coins').textContent=fmt(S.coins);$('hud-tp').textContent=fmt(S.tp);$('hud-fans').textContent=fmt(S.fans);
  $('hud-season').textContent=S.year+'年目　'+(S.phase==='season'?('シーズン第'+S.gameNo+'戦 / 24'):S.phase==='cs'?'クライマックス':S.phase==='js'?'日本シリーズ':S.phase==='draft'?'ドラフト会議':'オフシーズン')+((S.standings&&S.standings.some(t=>(t.w+t.l+t.d)>0))?(S.phase==='draft'?'　前季:'+myRank()+'位':'　順位:'+myRank()+'位'):'　順位:開幕前'); // IMP42-14: ドラフト中の順位表は前季の最終表なので「前季」と明示する（現季の順位と誤読されていた） // 全チーム0試合の開幕前は順位が無意味（並び順で1位に見えた）ため「開幕前」と出す
  $('hud-team').textContent='⚾ ドリームスターズ（'+S.year+'年目）';
  $('home-record-line').textContent='通算 '+fmt(S.career.wins)+'勝'+fmt(S.career.losses)+'敗 / リーグ優勝 '+fmt(S.career.titles)+'回 / 日本一 '+fmt(S.career.japan)+'回 / 球場Lv'+S.stadiumLv+' '+STADIUM_NAMES[S.stadiumLv-1]+' / 殿堂 '+fmt(S.hof.length)+'人'; // IMP41-12: ホーム通算ラインも fmt で桁区切りに揃える
  const stadSub=$('stadium-sub');if(stadSub)stadSub.textContent='Lv'+S.stadiumLv+' '+STADIUM_NAMES[S.stadiumLv-1];
  $('play-sub').textContent=nextMatchLabel();
  const idleMins=Math.min(480,((typeof S.idleBankMins==='number'&&isFinite(S.idleBankMins))?S.idleBankMins:0)+clamp((Date.now()-S.lastIdle)/60000,0,480)); // IMP40-7: 確定済みの分数も蓄積表示に含める // IMP35-6: 蓄積時間（何分ぶん貯まったか）も併記する（従来は金額と毎分レートだけで、上限8時間まであとどれだけ放置できるか分からなかった）
  const idleCapped=idleAmount()>0&&idleMins>=480; // 放置収入は8時間分（480分）が上限で、それ以上は貯まらない
  $('idle-amount').textContent=fmt(idleAmount())+' コイン（毎分'+idleRatePerMin()+'・蓄積 '+(idleMins>=60?(Math.floor(idleMins/60)+'時間'+Math.floor(idleMins%60)+'分'):Math.floor(idleMins)+'分')+' / 上限8時間）'+(idleCapped?' ⏰上限到達！ 受け取ってね':'');
  const idleBtn=$('btn-idle');if(idleBtn){idleBtn.disabled=idleAmount()<=0;idleBtn.textContent=idleCapped?'受け取る（満タン！）':'受け取る';} // 貯まっていない時は受け取るボタンを押せない見た目にする。上限到達時は「満タン」と出して、それ以上放置しても増えないことが分かるようにする（従来は無言で頭打ちになっていた）
  $('home-news').innerHTML=S.news&&S.news.length?S.news.slice(0,3).map(n=>'📰 '+esc(n)).join('<br>'):'📰'; // ニュースは最新3件まで表示
  // ミッション進捗をホームでも見えるように（受取可能な報酬の見落とし防止）
  if(S.missions&&S.missions.list){
    const claimable=S.missions.list.filter(m=>!m.claimed&&m.prog>=m.target).length;
    const done=S.missions.list.filter(m=>m.claimed).length;
    const ms=$('missions-sub');if(ms)ms.textContent='毎日'+S.missions.list.length+'つ（'+done+'/'+S.missions.list.length+'受取済'+(claimable?'・🎁'+claimable+'件受取可！':'')+'）'; // 総数は固定の「3」でなく実際のミッション数に連動させる
    if(claimable)$('home-news').innerHTML+='<br>🎯 受け取れるミッション報酬が'+claimable+'件あるよ！';
  }
}
function showHome(){
  S._night=false; // ホーム（球場を眺める拠点）は昼に戻す。従来はナイター試合の後にホームまで夜景のまま残っていた
  $('hud-season').style.visibility='visible';
  $('screen-game').classList.add('hidden');$('screen-panel').classList.add('hidden');$('screen-home').classList.remove('hidden');
  setCam('hub');buildStadium();refreshHUD();
  {const g=$('home-guide');if(g)g.classList.toggle('hidden',!!(S&&S.rulesSeen));} /* IMP44: 初回ガイドカードはルールを見たら消える */
  try{Ads.renderBanner();}catch(e){} /* IMP44: ホーム下部の広告バナー */
  const hn=$('home-next'); // ホームの次戦プレビュー帯（シーズンパネルを開かなくても相手と先発が分かるように）
  if(hn){try{
    if(S.phase==='season'){const oi=nextOppInfo();const od=oi.oppDef;const opp=oi.opp;const ms=myStarter();
      const oRkTxt=(()=>{if(!S.standings||!S.standings.some(t=>(t.w+t.l+t.d)>0))return '';const s2=S.standings.map(t=>({n:t.name,r:t.w+t.l?t.w/(t.w+t.l):0,w:t.w})).sort((a,b)=>b.r-a.r||b.w-a.w);const ix=s2.findIndex(x=>x.n===od.name);return ix>=0?'・現在'+(ix+1)+'位':'';})(); // ホーム帯でも相手の現在順位を出す（シーズンパネルと揃える。開幕前は順位が無意味なので出さない）
      hn.innerHTML='🔍 次戦プレビュー：<b>'+esc(od.name)+'</b>（総合力 '+opp.str+oRkTxt+'） 先発 '+esc(opp.pitcher.name)+'（球速目安 約'+Math.round(118+opp.pitcher.vel*0.42)+'km/h）'+(opp.reliever?' ｜ 控え '+esc(opp.reliever.name):'')+' ｜ 自軍先発予定 '+(ms?('<b>'+esc(ms.name)+'</b>（投手総合'+pitOverall(ms)+'）'):'未定')+(S.streak&&S.streak.n>=2?(' ｜ '+(S.streak.t==='W'?'🔥 '+S.streak.n+'連勝中！':'❄ '+S.streak.n+'連敗中…次で止めよう')):'');}
    else if(S.phase==='cs'||S.phase==='js'){const oi=nextOppInfo();const od=oi.oppDef;const opp=oi.opp;const ms=myStarter();
      hn.innerHTML=(S.phase==='cs'?'🏆 クライマックス・ファイナル':'👑 日本シリーズ')+'：<b>'+esc(od.name)+'</b>（総合力 '+opp.str+'） 先発 '+esc(opp.pitcher.name)+'（球速目安 約'+Math.round(118+opp.pitcher.vel*0.42)+'km/h）'+(opp.reliever?' ｜ 控え '+esc(opp.reliever.name):'')+' ｜ 自軍先発予定 '+(ms?('<b>'+esc(ms.name)+'</b>（投手総合'+pitOverall(ms)+'）'):'未定');} // 短期決戦でも実際の対戦相手と先発を出す（従来は一般文だけで、誰と当たるかホームでは分からなかった。生成は nextOppInfo のキャッシュで実試合と同一）。選手名は esc する（他画面と揃える）
    else if(S.phase==='draft')hn.innerHTML='🌱 ドラフト会議が待っている。新戦力を迎えよう。';
    else hn.innerHTML='📅 オフシーズン処理を進めると来季が始まる。';
  }catch(e){hn.textContent='';}}
  if(S._fireworks){S._fireworks=false;if(S.settings&&S.settings.fx===false){/* IMP41-16: 花火OFF設定では打ち上げない */}else{S._fireworksSpin=true;setTimeout(()=>{if(!M||M.finished)launchFireworks();},500);const _fwg=(window._fwSpinGen=(window._fwSpinGen||0)+1);setTimeout(()=>{if(window._fwSpinGen===_fwg)S._fireworksSpin=false;},9000); /* IMP43-14: スピン終了タイマーに世代を持たせ、前の勝利のタイマーが次のスピンを途中で止めないようにする */}} // 勝利の花火（PayPayドーム名物）。ホーム帰還直後に次の試合を始めた場合は打ち上げない（花火と効果音が次試合の冒頭に割り込んでいた）
}
let curPanelTitle='';
function openPanel(title,html){if($('screen-panel').classList.contains('hidden'))panelReturnFocus=document.activeElement||null;curPanelTitle=title;const pb=$('panel-body');const wasHidden=$('screen-panel').classList.contains('hidden');const keep=!wasHidden?pb.scrollTop:0;$('panel-title').innerHTML=title;pb.innerHTML=html;$('screen-panel').classList.remove('hidden');if(keep)pb.scrollTop=keep;if(wasHidden){const cb2=$('btn-panel-close');if(cb2){try{cb2.focus({preventScroll:true});}catch(e){}}}} // 再描画でスクロール位置を保持する（H14：長い一覧で毎回先頭に戻らない）。新規に開いた時だけ閉じるボタンへ初期フォーカスを移す（再描画のたびに奪わない）
function closePanel(){$('screen-panel').classList.add('hidden');if(panelReturnFocus&&document.contains(panelReturnFocus)){try{panelReturnFocus.focus({preventScroll:true});}catch(e){}}panelReturnFocus=null;}
function rerenderPanel(){ // 今開いているパネルを再描画する（H3：写真操作後に文脈無視で選手一覧へ飛ばないように）
  if($('screen-panel').classList.contains('hidden'))return;
  const t=curPanelTitle;
  if(t.includes('スカウト'))renderScout();
  else if(t.includes('選手・育成'))renderRoster();
  else if(t.includes('シーズン順位表'))renderSeason();
  else if(t.includes('球場'))renderStadium();
  else if(t.includes('記録・殿堂'))renderRecords();
  else if(t.includes('ミッション'))renderMissions();
  else if(t.includes('遊び方'))renderHelp();
  else renderRoster();
}
function rateText(r){return r>=1?'1.000':'.'+String(Math.round(r*1000)).padStart(3,'0');} // IMP40-15: 勝率も打率と同じ野球表記（先行ゼロなし）に統一する
function avgText(p){ // 打率表記：10割は「1.000」、それ以外は「.312」形式（旧実装は10割で「.1000」になっていた）
  if(!p.ss||!p.ss.ab)return '---';
  const a=p.ss.h/p.ss.ab;
  if(a>=1)return '1.000';
  const r=Math.round(a*1000);
  return r>=1000?'1.000':'.'+String(r).padStart(3,'0'); // 1999/2000打席のような四捨五入で1000に届くケースも「.1000」にしない
}
function ipText(ip){ // 投球回（アウト数保持）を野球表記に：5アウト=1.2
  return Math.floor(ip/3)+((ip%3)?'.'+(ip%3):'');
}
function eraOf(p){if(!p||!p.ss||!p.ss.ip)return null;return p.ss.er*9/(p.ss.ip/3);} // IMP41-9: 防御率の共通計算。分母の Math.max(1,…) クランプを外した（1回未満の投手が過小表示されていた。ip=0 は null で呼び出し側が除外する）
function eraText(p){ // 防御率表記：投球回0は「--」
  const e=eraOf(p);return e==null?'--':e.toFixed(2);
}
let _msMemo={key:'',v:null};
function myStarterMemo(){const k=S.year+'|'+S.phase+'|'+S.gameNo+'|'+S.players.map(p=>p.id+':'+(p.inj||0)+':'+(p.lastPitGame||0)+((p.kind==='P'||p.skill==='二刀流')?':'+pitOverall(p)+':'+(p.skill||''):'' )).join(','); /* IMP43-4: 選定を決める投手総合・特技もキーへ（特訓・キャンプ直後のバッジ陳腐化を防ぐ） */if(_msMemo.key===k)return _msMemo.v;const v=myStarter();_msMemo={key:k,v};return v;} // IMP42-10: 先発予定の計算（filter+ソート）を描画単位でメモ化する（従来は playerCard が選手ごとに myStarter() を呼び直し、一覧48枚で同じソートを48回繰り返していた）
function rankOf(p){ // 総合値→プロスピ風ランク（SS/S/A/B/C/D/E/F/G）
  const o=(p.meet!=null&&p.kind!=='P')?Math.round((p.meet+p.pow+p.run+p.def)/4):overall(p);
  return o>=90?'SS':o>=84?'S':o>=78?'A':o>=72?'B':o>=66?'C':o>=60?'D':o>=54?'E':o>=48?'F':'G';
}
function rankBadge(p){return '<span class="rank-badge rk-'+rankOf(p)+'">'+rankOf(p)+'</span>';}
function radarSvg(p){ // 能力レーダーチャート（4軸ダイヤモンド、SVG自作描画）
  const st=p.kind==='P'?[['球',p.vel],['制',p.ctl],['変',p.brk],['体',p.sta]]:[['ミ',p.meet],['パ',p.pow],['走',p.run],['守',p.def]];
  const cx=43,cy=43,R=33;
  const pt=(i,v)=>{const a=Math.PI/2*i-Math.PI/2,r=R*clamp(v,0,100)/100;return (cx+Math.cos(a)*r).toFixed(1)+','+(cy+Math.sin(a)*r).toFixed(1);};
  const grid=[1,.66,.33].map(f=>'<polygon points="'+[0,1,2,3].map(i=>pt(i,f*100)).join(' ')+'" fill="none" stroke="rgba(160,200,245,.28)" stroke-width="1"/>').join('');
  const shape='<polygon points="'+st.map((s,i)=>pt(i,s[1])).join(' ')+'" fill="rgba(255,217,77,.34)" stroke="#ffd94d" stroke-width="1.6"/>';
  const dots=st.map((s,i)=>{const a=Math.PI/2*i-Math.PI/2,r=R*clamp(s[1],0,100)/100;return '<circle cx="'+(cx+Math.cos(a)*r).toFixed(1)+'" cy="'+(cy+Math.sin(a)*r).toFixed(1)+'" r="2.2" fill="#ffd94d"/>';}).join('');
  const lbs=st.map((s,i)=>{const a=Math.PI/2*i-Math.PI/2,lx=cx+Math.cos(a)*(R+8),ly=cy+Math.sin(a)*(R+8);return '<text x="'+lx.toFixed(1)+'" y="'+(ly+3).toFixed(1)+'" font-size="8.5" fill="#cfe2f7" text-anchor="middle" font-weight="700">'+s[0]+'</text>';}).join('');
  return '<div class="radar-box"><svg width="86" height="86" viewBox="-7 -7 100 100">'+grid+shape+dots+lbs+'</svg><div class="radar-cap">能力チャート</div></div>'; // viewBoxに余白を持たせ、上下左右の軸ラベル（半径41+文字幅）が端で切れないようにする
}
function statBarsHtml(p){ // 能力値をバー表示（.statbar 活用）
  const bar=(lb,v)=>lb+' <span class="statbar"><i style="width:'+clamp(v,0,100)+'%"></i></span> '+v;
  if(p.kind==='P')return bar('球速',p.vel)+' '+bar('制球',p.ctl)+'<br>'+bar('変化',p.brk)+' '+bar('体力',p.sta);
  return bar('ミート',p.meet)+' '+bar('パワー',p.pow)+'<br>'+bar('走力',p.run)+' '+bar('守備',p.def);
}
function careerText(p){ // 通算成績の1行表示（活動がある時だけ）
  const c=p.career;if(!c||!(c.seasons>0||c.ab>0||c.ip>0))return '';
  if(p.kind==='P')return '<br><span class="small">📚 通算（'+c.seasons+'季）: '+c.w+'勝'+(c.l?' '+c.l+'敗':'')+(c.sv?' '+c.sv+'セーブ':'')+' 投球回'+ipText(c.ip)+' 奪三振'+c.k+' 失点'+c.er+'</span>';
  return '<br><span class="small">📚 通算（'+c.seasons+'季）: 安打'+c.h+' 本塁打'+c.hr+' 打点'+c.rbi+' 盗塁'+(c.sb||0)+((c.sbf)?'（失敗'+c.sbf+'）':'')+((c.ip)?' ｜ 投手通算: '+c.w+'勝'+(c.l?' '+c.l+'敗':'')+(c.sv?' '+c.sv+'セーブ':'')+' 投球回'+ipText(c.ip)+' 奪三振'+c.k:'')+'</span>'; // 二刀流は投手通算も併記する（従来は打者行だけだったため、投手として積んだ通算がカードで確認できなかった）
}
function playerCard(p,extra){
  if(!p||typeof p!=='object')return ''; // 呼び出し側の参照が外れていても画面ごと落ちないようにする（スカウト結果の展開など）
  const hasPhoto=!!photoOf(p);
  const joinedP=(typeof S!=='undefined'&&S&&Array.isArray(S.players)&&p.id!=null&&S.players.some(x=>x.id===p.id)); // 写真は在籍選手だけに設定できる（ドラフト候補や枠満杯で見送った選手のカードに、押しても無反応な死にボタンを出さない）
  const photoBtns=(joinedP?'<button class="btn mini" onclick="setPlayerPhoto('+p.id+')">📷 写真を設定</button>'+(hasPhoto?'<button class="btn mini sub" onclick="clearPlayerPhoto('+p.id+')">写真を消す</button>':''):'');
  return '<div class="card rar-card-'+p.rarity+'">'+radarSvg(p)+'<img class="portrait" alt="'+esc(p.name)+'の似顔絵" src="'+drawPortrait(p&&p.team?p:Object.assign({},p,{team:'スターズ'}))+'"><span class="nm rarity-'+p.rarity+'">['+p.rarity+'] '+esc(p.name)+'</span>'+(p.real?' <span class="small">🌟実在選手（'+esc(p.team)+'）</span>':'')+' <span class="small">'+((p.inj>0)?'🩹故障中（あと'+p.inj+'試合） ':'')+((p.form>=2)?'🔥絶好調 ':'')+((p.form<=-2)?'❄絶不調 ':'')+((p.form===1||p.form===-1)?'調子'+(p.form>0?'+1':'-1')+' ':'')+(((p.kind==='P'||p.skill==='二刀流')&&p.lastPitGame)?'前回登板：第'+Math.floor(p.lastPitGame)+'戦 ':'')+(((p.kind==='P'||p.skill==='二刀流')&&typeof myStarter==='function'&&typeof S!=='undefined'&&S&&S.phase==='season'&&myStarterMemo()===p)?'⚾次回先発予定'+((S.gameNo-(p.lastPitGame||-99)>=0&&S.gameNo-(p.lastPitGame||-99)<=1)?'（休養不足見込み）':'')+' ':'') /* IMP39-20/21 */+((p.age>=36)?'⚠引退間近 ':'')+p.age+'歳 '+esc(p.pos)+((p.real&&(p.no||(typeof NUMBERS!=='undefined'&&NUMBERS[p.name])))?' 背番号'+esc(p.no||(typeof NUMBERS[p.name]==='number'?NUMBERS[p.name]:'')):'')+' Lv'+p.lv+' '+rankBadge(p)+' 総合'+overall(p)+(p.skill?' / 特技:'+esc(p.skill):'')+' / 将来性'+esc(p.potential)+' / 次Lvまであと'+Math.max(0,p.lv*30-(p.exp||0))+'exp</span><br>'+
  '<span class="small">'+statBarsHtml(p)+'</span>'+(p.skill==='二刀流'?'<br><span class="small">⚾ 二刀流（投手としても起用可）: 球速'+p.vel+' 制球'+p.ctl+' 変化'+p.brk+' 体力'+p.sta+'</span>':'')+'<br><span class="small">今季: '+((p.ss.g)?p.ss.g+'試合 ':'')+(p.kind==='P'?('防御率相当 '+eraText(p)+' 奪三振'+p.ss.k+' 投球回'+ipText(p.ss.ip)+' ｜ '+(p.ss.w||0)+'勝'+((p.ss.l)?' '+p.ss.l+'敗':'')+((p.ss.sv)?' '+p.ss.sv+'セーブ':'')):('打率 '+avgText(p)+' 本'+p.ss.hr+' 打点'+p.ss.rbi+' 安打'+p.ss.h+' 盗塁'+(p.ss.sb||0)+((p.ss.sbf)?'（失敗'+p.ss.sbf+'）':'')))+(p.skill==='二刀流'?'<br>投手として今季: 防御率相当 '+eraText(p)+' 奪三振'+p.ss.k+' 投球回'+ipText(p.ss.ip)+' ｜ '+(p.ss.w||0)+'勝'+((p.ss.l)?' '+p.ss.l+'敗':'')+((p.ss.sv)?' '+p.ss.sv+'セーブ':''):'')+'</span>'+careerText(p)+'<div class="flexrow" style="margin-top:5px">'+(extra||'')+photoBtns+'</div></div>';
}
/* --- シーズン --- */
function removeFromRace(p){ // 実在選手が自軍に加入したらレース側の別人格を消す（C9：本数管理を本人の ss.hr に一本化）
  if(!p||!p.real||!Array.isArray(S.hrRace))return;
  S.hrRace=S.hrRace.filter(r=>!(r.name===p.name&&(r.team==null||r.team===p.team)));
}
function cleanRace(){ // レース表示前の掃除：自軍所属の実在選手がレース側に残っていたら除く
  if(!Array.isArray(S.hrRace))return;
  const owned=new Set(S.players.filter(pl=>pl.real).map(pl=>pl.name+'|'+pl.team));
  const ownedNames=new Set(S.players.filter(pl=>pl.real).map(pl=>pl.name));
  S.hrRace=S.hrRace.filter(r=>r.team? !owned.has(r.name+'|'+r.team) : !ownedNames.has(r.name));
}
function ensureHrRace(){ // 本塁打王レースの生成（シーズン画面を開いた時だけでなく、シーズン初戦の終了時にも作る。従来は画面を開くまで null のままで、途中の試合から開くと全員0本のレースがその時点から始まっていた）。自軍加入済みの実在選手はレース側に入れない（二重表示防止）。重複判定は名前+球団
  if(Array.isArray(S.hrRace))return S.hrRace;
  const ownedNames=new Set(S.players.filter(pl=>pl.real).map(pl=>pl.name+'|'+pl.team));
  S.hrRace=shuffle(REAL_PLAYERS.filter(r=>r.pos!=='投手'&&!ownedNames.has(r.name+'|'+r.team))).slice(0,5).map(r=>({name:r.name,team:r.team,hr:0}));
  return S.hrRace;
}
function renderSeason(){
  const sorted=S.standings.map((t,i)=>({t,i,rate:t.w+t.l?t.w/(t.w+t.l):0})).sort((a,b)=>b.rate-a.rate||b.w-a.w);
  const lead=sorted[0];
  const noGames=S.standings.every(t=>!(t.w>0)&&!(t.l>0)&&!(t.d>0)); // 全チーム未消化の間はGBを全行「--」に統一（1位だけ「--」で他が0.0になる不揃いを防ぐ）
  const rows=sorted.map((x,r)=>{const gb=(r===0||noGames)?'--':(((lead.t.w-x.t.w)+(x.t.l-lead.t.l))/2).toFixed(1);
    const prevIdx=Array.isArray(S.prevRankSnap)?S.prevRankSnap.indexOf(x.t.name):-1; // 前節からの順位変動（N44）
    const move=(prevIdx<0||noGames)?'':(prevIdx>r?' <span class="small" style="color:#7ee787">↑'+(prevIdx-r)+'</span>':prevIdx<r?' <span class="small" style="color:#ff9c9c">↓'+(r-prevIdx)+'</span>':' <span class="small">―</span>');
    return '<tr class="'+(x.i===0?'me-row':'')+'"><td><span class="pos-chip p'+(r+1)+'">'+(r+1)+'</span> '+esc(x.t.name)+move+'</td><td>'+x.t.w+'</td><td>'+x.t.l+'</td><td>'+x.t.d+'</td><td>'+rateText(x.rate)+'</td><td>'+gb+'</td><td>'+Math.max(0,24-(x.t.w+x.t.l+x.t.d))+'</td></tr>';}).join(''); // 残り試合数も出す（H7）
  const myIdx=sorted.findIndex(x=>x.i===0),meT=sorted[myIdx].t;
  const csNote=(S.phase!=='season'||noGames)?'':(myIdx<=2?'✅ 現在CS圏内（3位以内）！ この調子でキープしよう':'CSライン（3位）まで あと '+(((sorted[2].t.w-meT.w)+(meT.l-sorted[2].t.l))/2).toFixed(1)+' ゲーム差'); // CSラインまでの差（H7）。開幕前（全チーム未消化）は順位が無意味なので出さない
  openPanel('🏆 シーズン順位表（'+S.year+'年目・全24戦）',
   '<div style="overflow-x:auto"><table class="stand"><tr><th>チーム</th><th>勝</th><th>敗</th><th>分</th><th>勝率</th><th>GB</th><th>残</th></tr>'+rows+'</table></div>'+(csNote?'<p class="small" style="margin-top:6px">'+csNote+'</p>':'')+
   (()=>{if(!S.hrRace){ensureHrRace();save();} // 生成は ensureHrRace に一本化（試合終了時にも作る）。生成したら保存し、開き直すたびに顔ぶれが変わらないようにする
     cleanRace(); // 加入後にレース側へ残った別人格を除く（C9）
     const mineList=S.players.filter(pl=>pl.kind==='B'&&pl.ss.hr>0).sort((a,b)=>b.ss.hr-a.ss.hr).slice(0,2); // 自軍はトップ2までレースに載せる（従来は1位だけだった）
     const mineNames=new Set(mineList.map(m=>m.name));
     const race=S.hrRace.filter(r=>!(mineNames.has(r.name)&&!r.team)).concat(mineList.map(m=>({name:m.name+'（自軍）',hr:m.ss.hr}))).sort((a,b)=>b.hr-a.hr).slice(0,5); // IMP41-13: 除外は名前＋球団で判定する（同名の他球団レーサーが名前だけで消えていた。球団付きの要素は自軍の同名選手とは別人）
     if(!race.length||race[0].hr<=0)return '<h3 style="margin-top:10px">⚾ 本塁打王レース</h3><p class="small">まだ今季の本塁打は出ていない。最初の1本を打つのは誰だ？</p>'; // 全員0本の間は架空の順位を並べない
     return '<h3 style="margin-top:10px">⚾ 本塁打王レース</h3>'+race.map((r,i)=>'<div class="card"><span class="pos-chip p'+(i+1)+'">'+(i+1)+'</span> '+esc(r.name)+(r.team?' <span class="small">（'+esc(r.team)+'）</span>':'')+' — <b>'+Math.floor(r.hr||0)+'本</b></div>').join('');})()+ // IMP38-11: レース行に所属チームも併記する（データ側は名前+球団で同一性判定しているのに表示だけ球団が落ち、同名の別球団選手を区別できなかった） // レース名（自軍選手名を含む）も esc する（記録パネルと揃える）。本数は表示側でも整数化する（load 正規化を通らない経路でも小数・NaN を出さない）
   (()=>{if(S.phase==='draft'||S.phase==='off')return '';const oi=nextOppInfo();const od=oi.oppDef;const opp=oi.opp;const tp=opp.pitcher;const ms=myStarter();const oIdx=sorted.findIndex(x=>x.t.name===od.name);return '<div class="card" style="margin-top:10px">🔍 次戦プレビュー<br>相手：<b>'+esc(od.name)+'</b>（総合力 '+opp.str+(oIdx>=0&&!noGames?'・現在'+(oIdx+1)+'位':'')+'）<br>相手先発：<b>'+esc(tp.name)+'</b>（球速目安 約'+Math.round(118+tp.vel*0.42)+'km/h）'+(opp.reliever?'<br>相手控え投手：<b>'+esc(opp.reliever.name)+'</b>（球速目安 約'+Math.round(118+opp.reliever.vel*0.42)+'km/h）':'')+'<br>自軍先発予定：<b>'+(ms?esc(ms.name):'未定')+'</b>'+(ms?'（投手総合'+pitOverall(ms)+'）':'')+'<br><span class="small">※プレビューと実際の試合は同じ相手チーム（生成は次の1試合分を固定）</span></div>';})()+ // プレビューは実試合と同一のキャッシュ済みチームを使う（A9改：生成し直すと控えのランダム補充で数字が毎回変わった）。自軍先発予定（N4）と相手の現在順位（N66）も出す。選手名は esc する（他画面と揃える） // IMP38-10: プレビューは CS/JS でも出す（従来はレギュラーシーズンだけで、短期決戦ではシーズン画面から次戦相手が消えた。ホーム帯の IMP37-10 と揃える）
   (()=>{if(S.phase!=='season'||S.gameNo>24)return '';const items=[];for(let g=S.gameNo;g<=24;g++){const t=CPU_TEAMS[(g-1)%CPU_TEAMS.length];items.push('第'+g+'戦 vs '+esc(t.name)+(g===S.gameNo?'（次戦）':''));}return '<div class="card" style="margin-top:10px">🗓 残り日程（あと'+(25-S.gameNo)+'試合）<br><span class="small">'+items.join(' ／ ')+'</span></div>';})()+ // IMP38-17: 残りの対戦日程を一覧で出す（対戦相手は決定的ローテーションで全戦分が計算できるのに、従来は残り試合数の数字と次戦しか分からなかった）
   '<p class="small" style="margin-top:8px">次の試合：<b>'+esc(nextMatchLabel())+'</b>'+(S.streak&&S.streak.n>=2?'<br>'+(S.streak.t==='W'?'🔥 現在 '+S.streak.n+'連勝中！':'❄ 現在 '+S.streak.n+'連敗中…次で止めよう'):'')+'<br>3位以内でクライマックス進出、優勝で日本シリーズへ。シーズンは一生エンドレスに続く。選手は歳を取り、引退し、新人が入る。</p>'+
   '<div class="flexrow"><button class="btn gold" onclick="closePanel();if(S.phase===\'draft\')openDraft();else startMatch();">'+(S.phase==='draft'?'🌱 ドラフト会議へ':S.phase==='off'?'📅 シーズン終了処理へ':'⚾ 次の試合へ')+'</button></div>'); // ボタン文言もフェーズに連動（H12）
}
/* --- 選手・育成 --- */
function sortPlayers(arr){const k=S._sort||'ovr';const cp=arr.slice();
  if(k==='season'){const scP=p=>((p.ss.k||0)+(p.ss.w||0)*5+(p.ss.sv||0)*3-(p.ss.er||0)),scB=p=>((p.ss.h||0)+(p.ss.hr||0)*3+(p.ss.rbi||0)+(p.ss.sb||0));const sc=p=>p.kind==='P'?scP(p):(scB(p)+(p.skill==='二刀流'?scP(p):0));cp.sort((a,b)=>sc(b)-sc(a)||overall(b)-overall(a));} // IMP39-16: 二刀流は打撃＋投手の合算で評価する（記録画面の母集団（IMP38-9）と揃える。従来は打撃だけで投手実績が無視された） // IMP35-1: 今季成績順（打者は安打・本塁打・打点・盗塁、投手は奪三振・勝利・セーブ−失点で評価。従来は総合・Lv・年齢・本塁打・調子・位置しかなく、今季活躍している選手を成績で並べられなかった）
  else if(k==='age')cp.sort((a,b)=>a.age-b.age);else if(k==='lv')cp.sort((a,b)=>b.lv-a.lv||overall(b)-overall(a));
  else if(k==='hr')cp.sort((a,b)=>(b.ss.hr-a.ss.hr)||overall(b)-overall(a));
  else if(k==='form')cp.sort((a,b)=>((b.form||0)-(a.form||0))||overall(b)-overall(a)); // 調子順
  else if(k==='pos'){const PO={'捕手':0,'一塁':1,'二塁':2,'三塁':3,'遊撃':4,'左翼':5,'中堅':6,'右翼':7,'投手':8};cp.sort((a,b)=>((PO[a.pos]!=null?PO[a.pos]:9)-(PO[b.pos]!=null?PO[b.pos]:9))||overall(b)-overall(a));} // 守備位置順（N62）
  else cp.sort((a,b)=>overall(b)-overall(a));return cp;}
function doCamp(){
  if(S.campYear===S.year){toast('キャンプは年1回まで');return;}
  if(S.coins<500){toast('コインが足りない！（500必要）');return;}
  const ys=S.players.filter(pl=>pl.age<=26&&!(pl.inj>0)).sort((a,b)=>overall(b)-overall(a)).slice(0,3); // 故障中の若手は対象に含めない（特訓系の故障ガードと揃える。枠は次点の健康な若手で埋める）
  if(!ys.length){toast('26歳以下の若手（故障中を除く）がいないので、キャンプは開けない（コインは消費しない）');return;}
  // 実行前に確認モーダル（対象若手と効果を明示）
  modal('🏕 キャンプ確認','<div class="center">若手'+ys.length+'名をキャンプで鍛える（500コイン・年1回まで）'+(ys.length<3?'<br><span class="small">※対象の若手（26歳以下・故障中を除く）が'+ys.length+'名しかいないため、3名に満たない</span>':'')+'<br><br>'+ys.map(pl=>'<b>'+esc(pl.name)+'</b>（'+pl.age+'歳・総合'+overall(pl)+'）').join('<br>')+'<br><br><span class="small">効果：各選手の能力がランダムで1つ +3 上がる</span></div>',null,'やめておく'); // OK側は「閉じるだけ」なので文言を実態に合わせる（H15）。選手名は esc する（他画面と揃える）
  $('modal-body').innerHTML+='<div class="flexrow" style="justify-content:center;margin-top:6px"><button class="btn gold" onclick="doCampExec()">🏕 この内容で実施する</button></div>';
}
function doCampExec(){
  closeModal();
  if(S.campYear===S.year||S.coins<500)return;
  const ys=S.players.filter(pl=>pl.age<=26&&!(pl.inj>0)).sort((a,b)=>overall(b)-overall(a)).slice(0,3); // 実行側も故障中の若手を除外する（確認モーダル表示後に故障しても対象にしない）
  if(!ys.length)return;
  touch();S.coins-=500;S.campYear=S.year;
  const grown=ys.map(pl=>{const keys=growKeys(pl);const k1=pick(keys);const b4=pl[k1];pl[k1]=clamp(pl[k1]+3,20,99);return pl.name+'（'+STAT_JP[k1]+'+'+(pl[k1]-b4)+'）';}); // 表示は99クランプ後の実増分に揃える
  sfx('level');save();toast('🏕 キャンプ完了！ '+grown.join('・')+' が成長した');renderRoster();
}
function doTrade(){
  if(S.tradeYear===S.year){toast('トレードは年1回まで');return;}
  const bench=S.players.filter(pl=>pl.kind==='B'&&!pl.real&&pl.hero!==true).sort((a,b)=>overall(a)-overall(b))[0]; // 実在選手と主人公は放出しない
  const owned=new Set(S.players.filter(pl=>pl.real).map(pl=>pl.name+'|'+pl.team));
  const pool=REAL_PLAYERS.filter(r=>!owned.has(r.name+'|'+r.team)&&(r.pos==='投手'?S.players.filter(x=>x.kind==='P').length<16:S.players.filter(x=>x.kind==='B').length-1<32)); // 打者枠は放出で1つ空く前提で判定する（放出前の満杯判定だと、空くはずの枠を獲得に使えなかった） // 確認モーダルの候補数も実行時（execTrade）と同一条件にする（従来は野手だけで数えていて、投手含む実行プールより少なく表示されていた）。重複判定は名前+球団
  if(!bench||!pool.length){toast('トレード相手が見つからない');return;}
  {const bCntT=S.players.filter(x=>x.kind==='B').length;if(bCntT-1+(pool.some(r=>r.pos==='投手')?0:1)<9){toast('打者が9人を割る可能性があるのでトレードできない（獲得が投手だと試合が成立しなくなる）');return;}} // 放出は常に打者なので、戦力外と同じ最低人数ガードを付ける（従来はトレードだけ無防備で、獲得が投手だと打者0人にできた）
  // 確認はキャンプと同じ自作モーダルに統一する（H16：OS依存の confirm() を混在させない）
  modal('🔁 トレード確認','<div class="center"><b>'+esc(bench.name)+'</b>（'+bench.pos+'・総合'+overall(bench)+'）を放出して、実在選手を獲得する？<br><span class="small">獲得条件：まだ加入していない実在選手（投手含む）からランダムで1名（候補 '+pool.length+' 名）。トレードは年1回まで。</span></div>',null,'やめておく');
  $('modal-body').innerHTML+='<div class="flexrow" style="justify-content:center;margin-top:6px"><button class="btn gold" onclick="execTrade()">🔁 トレードを実行</button></div>';
}
function execTrade(){
  closeModal();settleIdle(); // IMP41-5: トレードで選手集合が変わる前に旧レート確定
  if(S.tradeYear===S.year)return;
  const bench=S.players.filter(pl=>pl.kind==='B'&&!pl.real&&pl.hero!==true).sort((a,b)=>overall(a)-overall(b))[0];
  const owned=new Set(S.players.filter(pl=>pl.real).map(pl=>pl.name+'|'+pl.team));
  const pool=REAL_PLAYERS.filter(r=>!owned.has(r.name+'|'+r.team)&&(r.pos==='投手'?S.players.filter(x=>x.kind==='P').length<16:S.players.filter(x=>x.kind==='B').length-1<32)); // 打者枠は放出で1つ空く前提で判定する（放出前の満杯判定だと、空くはずの枠を獲得に使えなかった） // 投手も獲得候補に（N5：従来は野手のみ）。種別の登録枠に空きがある候補だけ
  if(!bench||!pool.length){toast('トレード相手が見つからない');return;}
  {const bCntT=S.players.filter(x=>x.kind==='B').length;if(bCntT-1+(pool.some(r=>r.pos==='投手')?0:1)<9){toast('打者が9人を割る可能性があるのでトレードできない（獲得が投手だと試合が成立しなくなる）');return;}} // 実行側にも同じ最低人数ガード（確認モーダル表示後に編成が変わっていても安全に）
  touch();S.tradeYear=S.year;S.players=S.players.filter(x=>x!==bench);
  if(S.photos){delete S.photos['id'+bench.id];if(!(S.hof||[]).some(h=>h.name===bench.name))delete S.photos[bench.name];}purgePortraitCache(bench); // 放出選手の写真は残さない（同名新人への引き継ぎ防止）。ただし同名の殿堂入り選手がいる場合は殿堂表示用の名前キー写真を巻き添えで消さない（戦力外・写真削除の各経路と揃える）。3D顔キャッシュも掃除する
  const np=realToPlayer(pick(pool));S.players.push(np);removeFromRace(np);sfx('gacha');
  S.news.unshift('🔁 トレードで '+np.name+' を獲得（'+bench.name+' を放出）');save();toast('🔁 トレード成立！ '+np.name+' が加入');renderRoster(); // ニュースは save の前に積む（従来は保存後だったため、dirty が立たず自動セーブに拾われないまま終了するとニュースだけ消えた）
}
function renderRoster(){
  const filt=S._rosterFilter||'all'; // 絞り込み（H13）：レア度・故障中のみ・実在選手のみ
  const rq=(S._rosterQuery||'').trim(); // IMP38-18: 名前検索（部分一致）。絞り込みと併用できる
  const applyF=arr=>arr.filter(p=>(!rq||p.name.includes(rq))&&(filt==='all'?true:filt==='inj'?(p.inj>0):filt==='real'?!!p.real:p.rarity===filt));
  const bs=applyF(sortPlayers(S.players.filter(p=>p.kind==='B')));
  let ps=applyF(sortPlayers(S.players.filter(p=>p.kind==='P')));
  const tab=S._rosterTab||'all';
  const campable=S.players.some(pl=>pl.age<=26&&!(pl.inj>0)); // キャンプ対象（26歳以下・故障中を除く）がいなければボタンも無効にする（押してトーストで終わる食い違いの解消）
  const tradeBench=S.players.filter(pl=>pl.kind==='B'&&!pl.real&&pl.hero!==true).length>0;
  const tradeOwned=new Set(S.players.filter(pl=>pl.real).map(pl=>pl.name+'|'+pl.team));
  const tradePool=REAL_PLAYERS.some(r=>!tradeOwned.has(r.name+'|'+r.team)&&(r.pos==='投手'?S.players.filter(x=>x.kind==='P').length<16:S.players.filter(x=>x.kind==='B').length-1<32));
  const tradePoolP=REAL_PLAYERS.some(r=>!tradeOwned.has(r.name+'|'+r.team)&&r.pos==='投手'&&S.players.filter(x=>x.kind==='P').length<16);
  const tradeGuardBlocked=(S.players.filter(x=>x.kind==='B').length-1+(tradePoolP?0:1))<9; /* IMP43-9: 実行側（doTrade/execTrade）の打者9人ガードと同じ条件をボタン側でも判定する */
  const tradeable=tradeBench&&tradePool&&!tradeGuardBlocked;
  let h='<div class="small">TP（特訓ポイント）は試合とスカウト重複で貯まる。特訓1回=3TPで選んだ能力+2〜4。選手の特訓画面では特殊特訓（セット5TP／総合8TP／覚醒5TP）も選べる。Lvは試合経験で上がる。</div>'+
  '<div class="flexrow" style="margin:6px 0"><select class="sort-sel" aria-label="選手の並び替え" onchange="S._sort=this.value;renderRoster()"><option value="ovr"'+(S._sort==='ovr'?' selected':'')+'>総合順</option><option value="lv"'+(S._sort==='lv'?' selected':'')+'>Lv順</option><option value="age"'+(S._sort==='age'?' selected':'')+'>若い順</option><option value="hr"'+(S._sort==='hr'?' selected':'')+'>本塁打順</option><option value="form"'+(S._sort==='form'?' selected':'')+'>調子順</option><option value="pos"'+(S._sort==='pos'?' selected':'')+'>守備位置順</option><option value="season"'+(S._sort==='season'?' selected':'')+'>今季成績順</option></select> <!-- IMP35-1 --><button class="btn mini" onclick="doCamp()"'+(S.campYear===S.year||S.coins<500||!campable?' disabled':'')+'>🏕 '+(S.campYear===S.year?'キャンプ済（年1回）':!campable?'キャンプ（対象の若手なし）':'キャンプ(500)')+'</button><button class="btn mini" onclick="doTrade()"'+(S.tradeYear===S.year||!tradeable?' disabled':'')+'>🔁 '+(S.tradeYear===S.year?'トレード済（年1回）':tradeGuardBlocked?'トレード（打者不足で不可）':!tradeable?'トレード（候補なし）':'トレード')+'</button><button class="btn mini" onclick="doTeamTrain()"'+(S.tp<15||!S.players.some(p=>!(p.inj>0))?' disabled':'')+'>🏃 '+(S.players.some(p=>!(p.inj>0))?'チーム特訓(15TP)':'チーム特訓（対象の選手なし）')+'</button> <!-- IMP35-8: 全員故障中など対象がいない時もボタンを無効化する（キャンプボタンの対象なし無効化と揃える。従来は押してトーストで終わっていた） --></div>'+
  '<div class="flexrow" style="margin:2px 0 8px"><button class="btn mini'+(tab==='all'?' gold':' sub')+'" aria-pressed="'+(tab==='all')+'" onclick="S._rosterTab=\'all\';renderRoster()">全員（'+S.players.length+'）</button><button class="btn mini'+(tab==='B'?' gold':' sub')+'" aria-pressed="'+(tab==='B')+'" onclick="S._rosterTab=\'B\';renderRoster()">打者（'+S.players.filter(p=>p.kind==='B').length+'/32'+(S.players.filter(p=>p.kind==='B').length>32?' ⚠超過':'')+'）</button><button class="btn mini'+(tab==='P'?' gold':' sub')+'" aria-pressed="'+(tab==='P')+'" onclick="S._rosterTab=\'P\';renderRoster()">投手（'+S.players.filter(p=>p.kind==='P').length+'/16'+(S.players.filter(p=>p.kind==='P').length>16?' ⚠超過':'')+'）</button><input type="search" class="sort-sel" aria-label="選手名で検索" placeholder="🔎 名前で検索" value="'+esc(S._rosterQuery||'')+'" onchange="S._rosterQuery=this.value;renderRoster()"><select class="sort-sel" aria-label="選手の絞り込み" onchange="S._rosterFilter=this.value;renderRoster()"><option value="all"'+(filt==='all'?' selected':'')+'>絞り込みなし</option>'+['LEGEND','SSR','SR','R','N'].map(r=>'<option value="'+r+'"'+(filt===r?' selected':'')+'>'+r+'のみ</option>').join('')+'<option value="inj"'+(filt==='inj'?' selected':'')+'>🩹故障中のみ</option><option value="real"'+(filt==='real'?' selected':'')+'>🌟実在選手のみ</option></select></div>'+ // 枠上限の表示（H11）と絞り込み（H13）
  ((rq?'<p class="small">🔎 名前検索「'+esc(rq)+'」：'+(bs.length+ps.length)+'件ヒット</p>':'')+(((filt!=='all'||rq)&&!bs.length&&!ps.length)?'<p class="small">条件に合う選手はいない。</p>':'')); // IMP38-18: 検索中はヒット件数も出す
  if(tab!=='P'&&(bs.length||filt==='all'))h+='<h3>打者</h3>'+bs.map(p=>playerCard(p,rosterExtra(p))).join(''); // 絞り込みで該当者がいない側は、空の見出しだけが残らないようにする
  if(tab!=='B'&&(ps.length||filt==='all'))h+='<h3>投手</h3>'+ps.map(p=>playerCard(p,rosterExtra(p))).join('');
  // タブで片側だけ見ている時に該当者がいない場合は、空白のパネルでなく理由を出す（両方空の時は上の「条件に合う選手はいない」が既に出ている）
  if(tab==='B'&&!bs.length&&ps.length)h+='<p class="small">この条件に合う打者はいない。</p>';
  if(tab==='P'&&!ps.length&&bs.length)h+='<p class="small">この条件に合う投手はいない。</p>';
  if(tab==='all'&&filt!=='all'&&bs.length&&!ps.length)h+='<p class="small">投手は条件に合う選手がいない。</p>';
  if(tab==='all'&&filt!=='all'&&!bs.length&&ps.length)h+='<p class="small">打者は条件に合う選手がいない。</p>';
  if(tab==='all'&&filt==='all'&&!ps.length)h+='<p class="small">投手はまだいない。スカウトで獲得しよう。</p>';
  openPanel('👥 選手・育成',h);
}
function rosterExtra(p){ // 選手一覧のカード用ボタン（特訓＋戦力外）
  let h=' <button class="btn mini" onclick="trainMenu('+p.id+')">特訓</button>';
  if(!p.real&&p.hero!==true)h+=' <button class="btn mini sub" onclick="releasePlayer('+p.id+')">戦力外</button>';
  return h;
}
function releasePlayer(pid){ // 選手リリース（D1）：枠を空ける手段。主人公と実在選手は対象外
  const p=S.players.find(x=>x.id===pid);if(!p)return;
  if(p.hero===true){toast('主人公は放出できない');return;} // IMP41-4
  if(p.real){toast('実在選手は放出できない（トレードは年1回・放出は自軍の控え野手のみ、獲得は投手も対象）');return;}
  const sameKind=S.players.filter(x=>x.kind===p.kind).length;
  if(sameKind<=1){toast('その種別は最後の1人なので放出できない');return;}
  if(p.kind==='B'&&sameKind<=9){toast('打者が9人を割るので放出できない（試合が成立しなくなる）');return;} // 試合成立人数を割る放出は不可（助っ人埋めの異常状態が恒常化するため）
  if(p.kind==='P'&&sameKind<=2){toast('投手が2人を割るので放出できない（先発と継投が回らなくなる）');return;}
  modal('📋 戦力外の確認','<div class="center">'+esc(p.name)+'（'+p.pos+'・総合'+overall(p)+'）を戦力外にする？<br>この操作は取り消せない。登録枠が1つ空く。<br><br><button class="btn danger" onclick="doRelease('+p.id+')">戦力外にする</button></div>',null,'やめておく'); // ネイティブconfirmでなくゲーム内モーダルで確認（H15の統一。WebView/テスト環境でも止まらない）
}
function doRelease(pid){
  closeModal();settleIdle(); // IMP41-5: 選手集合が変わる前に旧レートで放置分を確定する（SSR/LEGEND 放出後も旧レートで遡及計算されていた）
  const p=S.players.find(x=>x.id===pid);if(!p||p.hero===true||p.real)return; // IMP41-4
  if(S.players.filter(x=>x.kind===p.kind).length<=1)return;
  if(p.kind==='B'&&S.players.filter(x=>x.kind==='B').length<=9)return; // 実行側にも下限ガード（確認表示後に編成が変わっていても安全に）
  if(p.kind==='P'&&S.players.filter(x=>x.kind==='P').length<=2)return;
  S.players=S.players.filter(x=>x!==p);
  if(S.photos){delete S.photos['id'+p.id];if(!(S.hof||[]).some(h=>h.name===p.name))delete S.photos[p.name];} // 退団選手の写真は残さない（同名新人への引き継ぎ防止）。ただし同名の殿堂入り選手がいる場合は殿堂表示用の名前キー写真を巻き添えで消さない
  purgePortraitCache(p);
  S.news.unshift('📋 '+p.name+' を戦力外とした');
  sfx('ui');save();renderRoster();refreshHUD();
  toast('📋 '+p.name+' を戦力外にした（枠が空いた）');
}
function trainMenu(pid){
  const p=S.players.find(x=>x.id===pid);if(!p)return;
  const stats=p.kind==='P'?[['vel','球速'],['ctl','制球'],['brk','変化'],['sta','体力']]:[['meet','ミート'],['pow','パワー'],['run','走力'],['def','守備']];
  const setDefs=p.kind==='P'?[['pit1','投球セット（球速＋制球）'],['pit2','変化球セット（変化＋体力）']]:[['bat1','打撃セット（ミート＋パワー）'],['bat2','走守セット（走力＋守備）']];
  if(p.skill==='二刀流'&&p.kind!=='P'){stats.push(['vel','球速'],['ctl','制球'],['brk','変化'],['sta','体力']);setDefs.push(['pit1','投球セット（球速＋制球）'],['pit2','変化球セット（変化＋体力）']);} // 二刀流は投手能力の特訓・セット特訓・覚醒も選べるようにする（従来は打者分しか並ばず、投手能力を伸ばす手段が画面にもなかった）
  const special='<h3>⚡ 特殊特訓</h3>'+
   '<div class="card"><b>🎯 セット特訓（5TP）</b><br><span class="small">2つの能力を同時に +2 伸ばす、お得な組み合わせ練習。</span><div class="flexrow" style="margin-top:5px">'+setDefs.map(sd=>'<button class="btn mini" onclick="doTrainSet('+pid+',\''+sd[0]+'\')"'+(S.tp<5||p.inj>0||(TRAIN_SETS[sd[0]]||[]).every(k=>p[k]>=99)?' disabled':'')+'>'+sd[1]+'</button>').join('')+'</div></div>'+
   '<div class="card"><b>🌈 総合特訓（8TP）</b><br><span class="small">全能力を +1 ずつ底上げ。弱点を作らない万能型の仕上げに。</span><br><button class="btn mini gold" onclick="doTrainAll('+pid+')"'+(S.tp<8||p.inj>0?' disabled':'')+'>総合特訓する</button></div>'+
   '<div class="card"><b>🔥 覚醒特訓（5TP）</b><br><span class="small">1能力に集中特訓。成功率65%で <b>+6〜9</b> の大ジャンプ、失敗でも +1 は保証。</span><div class="flexrow" style="margin-top:5px">'+stats.map(s=>'<button class="btn mini danger" onclick="doTrainAwake('+pid+',\''+s[0]+'\')"'+(S.tp<5||p.inj>0||p[s[0]]>=99?' disabled':'')+'>'+s[1]+' 覚醒</button>').join('')+'</div></div>';
  openPanel('💪 特訓：'+esc(p.name),'<p>TP: '+fmt(S.tp)+'（通常特訓 1回 3TP）</p>'+(p.inj>0?'<p class="small">🩹 故障中（あと'+p.inj+'試合）は特訓できない</p>':'')+stats.map(s=>{const v=p[s[0]];return '<div class="card"><b>'+s[1]+'</b> 現在 '+v+' <span class="statbar"><i style="width:'+clamp(v,0,100)+'%"></i></span> '+(v>=99?'<span class="small">👑 MAX（これ以上上がらない）</span>':((v>=95?'<span class="small">あと'+(99-v)+'でMAX！</span> ':'')+'<button class="btn mini gold" onclick="doTrain('+pid+',\''+s[0]+'\')"'+(S.tp<3||p.inj>0||v>=99?' disabled':'')+'>+特訓</button>'))+'</div>';}).join('')+special+'<button class="btn mini" onclick="renderRoster()">← 選手一覧へ</button>');
}
const TRAIN_SETS={bat1:['meet','pow'],bat2:['run','def'],pit1:['vel','ctl'],pit2:['brk','sta']}; // セット特訓の対象能力
function trainGuard(p,cost){ // 特訓共通ガード（故障・TP）
  if(p.inj>0){toast('🩹 故障中は特訓できない（あと'+p.inj+'試合）');return false;}
  if(S.tp<cost){toast('TPが足りない！（'+cost+'TP必要）試合やスカウトで貯めよう');return false;}
  return true;
}
function doTrainSet(pid,setKey){
  const p=S.players.find(x=>x.id===pid);if(!p||!TRAIN_SETS[setKey])return;
  const keys=TRAIN_SETS[setKey];
  if(keys.every(k=>p[k]>=99)){toast('👑 セットの能力は両方MAXだ');return;}
  if(!trainGuard(p,5))return;
  touch();S.tp-=5;const diffs=[];const gains=keys.map(k=>{const b=p[k];p[k]=clamp(p[k]+2,20,99);diffs.push(p[k]-b);return (STAT_JP[k]||k)+' +'+(p[k]-b);});
  missionAdd('train',1);sfx('level');save();toast(p.name+' のセット特訓！ '+gains.join(' / '));popupN('+'+diffs.join(' +'),'#7be495');trainMenu(pid);refreshHUD(); // ポップアップも実差分で出す（従来は常時 +2 固定で、99クランプ時は過大表示だった）
}
function doTrainAll(pid){
  const p=S.players.find(x=>x.id===pid);if(!p)return;
  const keys=growKeys(p);
  if(keys.every(k=>p[k]>=99)){toast('👑 全能力MAXだ');return;}
  if(!trainGuard(p,8))return;
  touch();S.tp-=8;const upN=keys.filter(k=>p[k]<99).length;const maxN=keys.length-upN;keys.forEach(k=>{p[k]=clamp(p[k]+1,20,99);});
  missionAdd('train',1);sfx('level');save();toast(p.name+' の総合特訓！ '+upN+'能力が +1'+(maxN?'（'+maxN+'能力はMAXで変化なし）':''));popupN('+1 ×'+upN,'#7be495');trainMenu(pid);refreshHUD(); // 99の能力は +0 なので「全能力+1」と断言しない（実態表示に揃える）
}
function doTrainAwake(pid,key){
  const p=S.players.find(x=>x.id===pid);if(!p)return;
  if(p[key]>=99){toast('👑 その能力はもうMAX（99）だ');trainMenu(pid);return;}
  if(!trainGuard(p,5))return;
  touch();S.tp-=5;const big=Math.random()<0.65;const up=big?ri(6,9):1;const b=p[key];p[key]=clamp(p[key]+up,20,99);
  missionAdd('train',1);sfx(big?'fanfare':'level');save();
  toast(big?('🔥 覚醒！！ '+p.name+' の'+(STAT_JP[key]||'能力')+'が +'+(p[key]-b)+' 大ジャンプ！'):('覚醒特訓は不発…でも '+p.name+' の'+(STAT_JP[key]||'能力')+' +'+(p[key]-b)));
  popupN('+'+(p[key]-b),big?'#ffd94d':'#7be495');trainMenu(pid);refreshHUD();
}
function doTeamTrain(){
  if(S.tp<15){toast('TPが足りない！（チーム特訓は15TP）');return;}
  const targets=S.players.filter(p=>!p.retired&&!(p.inj>0));
  if(!targets.length){toast('特訓できる選手がいない');return;}
  touch();S.tp-=15;let n=0;
  targets.forEach(p=>{const keys=growKeys(p);const cand=keys.filter(k=>p[k]<99);if(!cand.length)return;const k=pick(cand);p[k]=clamp(p[k]+1,20,99);n++;});
  missionAdd('train',1);sfx('level');save();toast('🏃 チーム特訓！ '+n+'人の能力が +1 上がった');renderRoster();refreshHUD();
}
function doTrain(pid,key){
  const p=S.players.find(x=>x.id===pid);if(!p)return;
  if(p.inj>0){toast('🩹 故障中は特訓できない（あと'+p.inj+'試合）');return;}
  if(p[key]>=99){toast('👑 その能力はもうMAX（99）だ');trainMenu(pid);return;}
  if(S.tp<3){toast('TPが足りない！ 試合やスカウトで貯めよう');return;}
  touch();S.tp-=3;const upB=p[key];p[key]=clamp(p[key]+ri(2,4),20,99);const up=p[key]-upB;missionAdd('train',1);sfx('level');save();
  toast(p.name+' の'+(STAT_JP[key]||'能力')+'が +'+up+' 上がった！');popupN('+'+up,'#7be495');trainMenu(pid);refreshHUD();
}
/* --- スカウト（ガチャ） --- */
/* --- 写真インポート（本人の端末の写真だけを使う：外部送信なし・端末内保存） --- */
let photoTarget=null; // {id, name}
function purgePortraitCache(p){if(!p)return;_facePhotoFailed.delete('faceid'+p.id);_facePhotoFailed.delete('facenm'+(p.name||'')+'|'+(p.team||''));const nm=p.name||'';const keys=new Set(['faceid'+p.id,'facenm'+nm+'|'+(p.team||'')]);if(nm)keys.add(nm+(p.team||'')+'|'+(p.pos||'')+'|'+(p.rarity||'')+'|'+(p.kind||''));Object.keys(_portraitCache).forEach(k=>{if(keys.has(k)){const tv=_portraitCache[k];if(tv&&tv.isTexture)tv.dispose();delete _portraitCache[k];}});} // 写真まわりのキャッシュ掃除を共通化する。対象は完全一致キーだけ（従来の部分一致 includes は「佐藤」で「佐藤輝明」など他選手の顔まで巻き添えで消し、空名では全消去になった）。在籍選手の3D顔キーは 'faceid<id>' で名前を含まないため、従来の名前一致だけでは写真を替えても3Dの頭だけ古い写真が残った
function setPlayerPhoto(pid){const p=S.players.find(x=>x.id===pid);if(!p){toast('その選手はまだ在籍していないので写真は設定できない（加入後に選手一覧から設定してね）');return;}photoTarget={id:p.id,name:p.name};$('photo-input').click();toast(p.name+' の写真を選んでね（端末内だけに保存される）');}
function clearPlayerPhoto(pid){const p=S.players.find(x=>x.id===pid);touch();if(S.photos){delete S.photos['id'+pid];if(p&&!(S.hof||[]).some(h=>h.name===p.name))delete S.photos[p.name];}purgePortraitCache(p);save();rerenderPanel();toast('写真を消した');}
function onPhotoFile(ev){
  const f=ev.target.files&&ev.target.files[0];if(!f||!photoTarget)return;
  if(f.size>15*1024*1024){toast('⚠ その写真は大きすぎる（15MBまで）',4200);photoTarget=null;ev.target.value='';return;} // IMP40-10: 入口でファイルサイズを弾く（巨大ファイルはデコード前にメモリを食い潰した）
  const tgt=photoTarget;
  const img=new Image();
  img.onload=()=>{
    if(img.width*img.height>40000000){toast('⚠ その画像は解像度が大きすぎる',4200);photoTarget=null;ev.target.value='';return;} // IMP40-10: 画素数も入口で弾く
    const W=140,H=167,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'); // 保存サイズを少し小さくして、セーブ容量の圧迫を遅らせる（表示は object-fit で埋めるので見た目は変わらない）
    const s=Math.max(W/img.width,H/img.height);x.drawImage(img,(W-img.width*s)/2,(H-img.height*s)/2,img.width*s,img.height*s);
    if(!S.photos)S.photos={};
    const dataUrl=cv.toDataURL('image/jpeg',0.75);
    const oldLen=(typeof S.photos['id'+tgt.id]==='string')?S.photos['id'+tgt.id].length:0;
    const totalLen=Object.values(S.photos).reduce((a,v)=>a+(typeof v==='string'?v.length:0),0)-oldLen+dataUrl.length; // 差し替え時は元の分を引いて数える
    if(totalLen>4200000){toast('⚠ 写真の合計が大きすぎて保存できない。誰かの写真を消してからにしてね',4600);photoTarget=null;ev.target.value='';return;} // 従来は警告だけで保存し、localStorage上限でセーブ全体が失敗して進行が巻き戻ることがあった。上限前に止める
    if(totalLen>3200000)toast('⚠ 写真データが大きくなっている。増やしすぎるとセーブできなくなることがある',4600);
    touch();S.photos['id'+tgt.id]=dataUrl; // 写真は選手idに紐づける（同名の別人へ引き継がない）
    if(!(S.hof||[]).some(h=>h.name===tgt.name))delete S.photos[tgt.name]; // 同名の殿堂入り選手がいる場合は殿堂用の名前キー写真を消さない
    purgePortraitCache({id:tgt.id,name:tgt.name,team:(S.players.find(x=>x.id===tgt.id)||{}).team});
    save();sfx('coin');vib('0,30');toast(tgt.name+' の写真を設定した！');photoTarget=null;ev.target.value='';
    if(!$('screen-panel').classList.contains('hidden'))rerenderPanel();
  };
  img.onerror=()=>{toast('その画像は読み込めなかった');photoTarget=null;ev.target.value='';}; // 失敗時も input を空に戻す（残ったままだと同ファイルの再選択で change が発火せず選び直せなかった）
  const rd=new FileReader();rd.onload=()=>{img.src=rd.result;};rd.onerror=()=>{toast('そのファイルは読み込めなかった');photoTarget=null;ev.target.value='';};rd.readAsDataURL(f);
}
let lastScoutResult=''; // 直近のスカウト結果HTMLを保持する（写真設定などで rerenderPanel が引数なしで再描画しても、引いたばかりの結果カードが消えないように）
let lastScoutHeads=null; // 直近のスカウト結果の「顔ぶれ」（加入選手の id と見送り分の選手実体）。再描画時にカードを現在状態で作り直すために保持する
function scoutResultHtml(){ // 結果カードを現在の選手状態から再生成する（写真の付け替え・削除を結果カードにも反映するため）
  const h=lastScoutHeads;if(!h)return lastScoutResult;
  if(h.type==='single'){const p=S.players.find(x=>x.id===h.id);return p?h.title+playerCard(p,rosterExtra(p)):h.title+'<p class="small">（その選手はもう在籍していない）</p>';} // 退団済みの結果は無言の空白にせず、その旨を出す
  let out=h.head;
  h.entries.forEach(e=>{if(e.joined){const p=S.players.find(x=>x.id===e.id);if(p)out+=playerCard(p,rosterExtra(p));else out+='<p class="small">（その選手はもう在籍していない）</p>';}else{out+=playerCard(e.obj)+'<p class="small" style="margin:-4px 0 8px">↪ 枠満杯で見送り（TP+5に変換済み）</p>';}});
  const comp=h.compact.map(id=>{const p=S.players.find(x=>x.id===id);return p?'<button type="button" class="scout-line" onclick="scoutLineExpand(this,'+p.id+')">'+esc(p.name)+'（'+(p.kind==='P'?'投手':p.pos)+'・総合'+overall(p)+'）<span class="rarity rarity-'+p.rarity+'">'+p.rarity+'</span></button>':'<p class="small">（その選手はもう在籍していない）</p>';}).join('');
  if(comp)out+='<div class="card"><b>その他の加入選手</b>'+comp+'</div>';
  return out;
}
function renderScout(resultHtml){
  if(resultHtml!=null)lastScoutResult=resultHtml;
  else if(lastScoutHeads)lastScoutResult=scoutResultHtml(); // 引数なしの再描画（写真操作後など）では顔ぶれから作り直す（従来は生成時点の HTML 文字列を貼るだけだったため、写真を設定/削除しても結果カードだけ古い写真のまま残った）
  openPanel('🔍 スカウト（1回 300コイン）',
   '<p>新しい選手を発掘する。確率は N 45% / R 30% / SR 17% / SSR 6.5% / <span class="rarity-LEGEND">LEGEND 1.5%</span>。<br>登録枠は打者32人・投手16人まで。枠がいっぱいの選手は加入せず、代わりにTP+5が入る。<br>現在の登録：打者 '+S.players.filter(p=>p.kind==='B').length+'/32 ・ 投手 '+S.players.filter(p=>p.kind==='P').length+'/16<br>📷 選手カードの「写真を設定」から、自分のスマホにある実写真をその選手の顔写真にできます（写真は端末の中だけに保存され、外に送られません）。</p>'+
   '<div class="flexrow"><button class="btn gold big" onclick="doScout()"'+(S.coins<300?' disabled':'')+'>🔍 スカウトする（300）</button><button class="btn gold big" onclick="doScout10()"'+(S.coins<2700?' disabled':'')+'>🔍 10連（2700・1回分お得）</button><span>所持コイン: '+fmt(S.coins)+' ・ 所持TP: '+fmt(S.tp)+'</span></div>'+ // IMP37-8: 枠満杯変換で貯まるTPの残高もスカウト画面で見えるようにする（従来はHUDまで戻らないと分からなかった）
   (S.coins<300?'<p class="small">あと '+fmt(300-S.coins)+' コインでスカウトできる</p>':S.coins<2700?'<p class="small">10連まであと '+fmt(2700-S.coins)+' コイン</p>':'')+
   '<p class="small">🎰 天井まであと '+Math.max(0,30-(S.scoutPity||0))+' 回（30回でSSR以上確定・10連でもカウント） <span class="statbar"><i style="width:'+Math.round(clamp(S.scoutPity||0,0,30)/30*100)+'%"></i></span> 現在 '+Math.min(30,S.scoutPity||0)+' 回</p>'+ // IMP35-3: 天井までの進捗をバーでも出す（数字だけだと残り回数の遠さが掴みにくかった）。復元セーブ等で scoutPity が30を超えていても「あと-5回」のような負数表示にしない
   '<div class="card" style="margin-top:10px"><b>🌟 リアル選手スカウト（800コイン）</b><br><span class="small">NPB12球団＋MLBの実在選手 '+REAL_PLAYERS.length+'名からランダムで1名が必ず加入！（未加入の選手のみ・登録枠に空きのある種別から選ばれる）大谷翔平・山本由伸・ジャッジ・村上宗隆…全員実名・実能力値。</span><br><span class="small">📚 コレクション進捗：所持 '+new Set(S.players.filter(p=>p.real).map(p=>p.name+'|'+p.team)).size+' / 全 '+REAL_PLAYERS.length+' 名（あと '+Math.max(0,REAL_PLAYERS.length-new Set(S.players.filter(p=>p.real).map(p=>p.name+'|'+p.team)).size)+' 名）</span>'+(()=>{const ownedR=new Set(S.players.filter(p=>p.real).map(p=>p.name+'|'+p.team));const un=REAL_PLAYERS.filter(r=>!ownedR.has(r.name+'|'+r.team));if(!un.length)return '<br><span class="small">🎉 実在選手は全員加入済み！</span>';const roomB=S.players.filter(x=>x.kind==='B').length<32,roomP=S.players.filter(x=>x.kind==='P').length<16;const anyRoom=un.some(r=>r.pos==='投手'?roomP:roomB);if(!anyRoom)return '<br><span class="small">🚧 登録枠がいっぱいで加入できない（打者 '+S.players.filter(x=>x.kind==='B').length+'/32・投手 '+S.players.filter(x=>x.kind==='P').length+'/16）。選手・育成の「戦力外」で枠を空けよう</span>';return '';})()+(S.coins<800?'<br><span class="small">あと '+fmt(800-S.coins)+' コインで引ける</span>':'')+'<br><button class="btn gold" onclick="doRealScout()"'+(S.coins<800||!(()=>{const _o15=new Set(S.players.filter(p=>p.real).map(p=>p.name+'|'+p.team));const _nP15=S.players.filter(x=>x.kind==='P').length,_nB15=S.players.filter(x=>x.kind==='B').length;return REAL_PLAYERS.some(r=>!_o15.has(r.name+'|'+r.team)&&(r.pos==='投手'?_nP15<16:_nB15<32));})()?' disabled':'') /* IMP43-15: 所持Setと人数は1回だけ計算する（従来は候補ごとに Set を作り直す O(n^2) だった） */+'>🌟 リアル選手を獲得する（800）</button></div>'+((resultHtml!=null?resultHtml:lastScoutResult)||''));
}
function scoutPull(){
  // 1回分の抽選（天井カウント共有）。戻り値 {p, joined, kind}
  const kind=Math.random()<0.32?'P':'B';
  touch();
  S.scoutPity=(S.scoutPity||0)+1;
  let p,guaranteed=false,naturalRare=false;
  const scoutBonus=Math.min(S.year*0.4,12); // 年次スケールに上限（H5：後年になるほどレア度の差が消えるのを防ぐ）
  if(S.scoutPity>=30){p=genPlayer(kind,'SSR',scoutBonus);guaranteed=true;}
  else{p=genPlayer(kind,null,scoutBonus);if(p.rarity==='SSR'||p.rarity==='LEGEND')naturalRare=true;}
  let joined=true;
  if(S.players.filter(x=>x.kind===kind).length>=(kind==='P'?16:32)){addTp(5);joined=false; // IMP42-6: 見送りでは天井・自然レアの消費をしない（pity は到達分を保持し、枠が空いた次の抽選で確定を消費する。従来は SSR を見送った上に pity まで 0 へ戻り、30回分の保証が無言で消えた）
    if(guaranteed)S.scoutPity=30;}
  else{S.players.push(p);if(guaranteed||naturalRare)S.scoutPity=0;}
  return {p,joined,kind,guaranteed};
}
function doScout(){
  if(S.coins<300){toast('コインが足りない！ 試合で稼ごう');return;}
  settleIdle();S.coins-=300;missionAdd('scout',1); /* IMP40-7 */ sfx('gacha');
  const pityBefore=S.scoutPity||0;
  const r=scoutPull(),p=r.p;
  if(r.joined&&pityBefore+1>=30)toast('🎰 天井到達！ SSR以上確定スカウト！'); // IMP42-6: 天井トーストは加入した時だけ（見送り時は保持の案内を結果側に出す）
  const extra=r.joined?playerCard(p,rosterExtra(p)):'<br>枠がいっぱいのため見送り、代わりに TP+5'+(r.guaranteed?'<br>🎰 天井は保持された！ 枠を空けて引けば SSR以上が確定で加入する':''); // 結果画面からそのまま特訓・戦力外へ行ける（N53） // IMP42-6: 天井保持の案内
  if(r.joined&&(p.rarity==='SSR'||p.rarity==='LEGEND')){flash();banner(p.rarity+' 出現！！');vib('0,80,60,160');popupN(p.rarity+'!','#ffd94d');} // IMP42-6: 出現バナーも加入した時だけ
  S.news.unshift(r.joined?(p.rarity+' の'+(r.kind==='P'?'投手':'選手')+' '+p.name+' を発掘！'):(p.name+'（'+p.rarity+'）は登録枠が満杯で見送り、代わりにTP+5'));save();refreshHUD(); // 枠満杯で加入していない選手を「発掘！」と報じない（結果画面の見送り表示とニュースを一致させる）
  lastScoutHeads=r.joined?{type:'single',title:'<div class="gacha-result">✨ 結果 ✨</div>',id:p.id}:null;
  renderScout('<div class="gacha-result">✨ 結果 ✨</div>'+extra);
}
function scoutLineExpand(el,pid){ // 10連結果の1行表示をタップでカードに展開する。選手が既に在籍していない場合は落ちずに知らせる
  const p=S.players.find(x=>x.id===pid);
  if(!p){toast('その選手はもう在籍していない');return;}
  const par=el.parentNode,idx=par?Array.prototype.indexOf.call(par.children,el):-1;
  el.outerHTML=playerCard(p,rosterExtra(p)); // 展開カードも他の結果カードと同じく特訓・戦力外ボタンを付ける（従来は展開した途端にボタンが消える不揃いがあった）
  if(par&&idx>=0){const card=par.children[idx];if(card){card.setAttribute('tabindex','-1');try{card.focus({preventScroll:true});}catch(e){}}} // 展開でボタン要素が消えるとキーボードのフォーカスが body へ落ちて操作が先頭に戻っていたため、展開後のカードへフォーカスを引き継ぐ
}
function doScout10(){ // IMP39-22: 高額スカウトは確認モーダルを挟む（キャンプ・トレードと揃える。単発300は即時のまま）
  if(S.coins<2700){toast('コインが足りない！（10連は2700必要）');return;}
  modal('🔍 10連スカウト確認','<div class="center">10連スカウトを引く（2700コイン）<br><span class="small">所持コイン：'+fmt(S.coins)+' ／ 天井（SSR以上確定）まで：あと '+Math.max(0,30-(S.scoutPity||0))+' 回 ／ 登録枠：打者 '+S.players.filter(x=>x.kind==='B').length+'/32・投手 '+S.players.filter(x=>x.kind==='P').length+'/16（満杯の種別はTP+5に変換）</span></div>',null,'やめておく');
  $('modal-body').innerHTML+='<div class="flexrow" style="justify-content:center;margin-top:6px"><button class="btn gold" onclick="doScout10Exec()">🔍 2700コインで引く</button></div>';
}
function doScout10Exec(){
  closeModal();
  if(S.coins<2700){toast('コインが足りない！（10連は2700必要）');return;}
  settleIdle();S.coins-=2700;missionAdd('scout',10); /* IMP40-7 */ sfx('gacha');
  const res=[];let ceilingHit=false,ceilingKept=false;
  for(let i=0;i<10;i++){const r0=scoutPull();res.push(r0);if(r0.guaranteed&&r0.joined)ceilingHit=true;if(r0.guaranteed&&!r0.joined)ceilingKept=true;} // IMP42-6: 天井は「確定が加入した時」だけ到達扱い。見送り分は保持扱いで別表示にする
  const cnt={};res.forEach(r=>{cnt[r.p.rarity]=(cnt[r.p.rarity]||0)+1;});
  const cntTxt=['LEGEND','SSR','SR','R','N'].filter(k=>cnt[k]).map(k=>'<span class="rarity-'+k+'">'+k+'×'+cnt[k]+'</span>').join(' / ');
  const skipped=res.filter(r=>!r.joined).length;
  if(cnt.SSR||cnt.LEGEND){flash();banner('10連で '+(cnt.LEGEND?'LEGEND ':'')+(cnt.SSR?'SSR ':'')+'出現！');vib('0,80,60,160');sfx('hr');}
  S.news.unshift('スカウト10連：'+['LEGEND','SSR','SR','R','N'].filter(k=>cnt[k]).map(k=>k+'×'+cnt[k]).join(' '));save();refreshHUD();
  const RORD={N:0,R:1,SR:2,SSR:3,LEGEND:4};
  const sorted=res.slice().sort((a,b)=>overall(b.p)-overall(a.p));
  const fullCards=sorted.filter(r=>RORD[r.p.rarity]>=2||!r.joined); // SR以上と見送り分はフルカード（D8）
  const compactLines=sorted.filter(r=>RORD[r.p.rarity]<2&&r.joined); // R/Nは1行表示、タップでカード展開
  lastScoutHeads={type:'ten',head:'<div class="gacha-result">✨ 10連結果 ✨</div><div class="card" style="text-align:center"><b>'+cntTxt+'</b>'+(ceilingHit?'<br>🎰 天井到達！ この10連にSSR以上確定が含まれていた':'')+(ceilingKept?'<br>🎰 天井到達分は枠満杯で見送りになったため保持された（枠を空けて引けば確定加入）':'')+(skipped?'<br><span class="small">枠満杯で見送り '+skipped+'名分は TP+'+(skipped*5)+' に変換</span>':'')+'</div>',entries:fullCards.map(r=>({id:r.p.id,joined:r.joined,obj:r.joined?null:r.p})),compact:compactLines.map(r=>r.p.id)};
  renderScout('<div class="gacha-result">✨ 10連結果 ✨</div><div class="card" style="text-align:center"><b>'+cntTxt+'</b>'+(ceilingHit?'<br>🎰 天井到達！ この10連にSSR以上確定が含まれていた':'')+(ceilingKept?'<br>🎰 天井到達分は枠満杯で見送りになったため保持された（枠を空けて引けば確定加入）':'')+(skipped?'<br><span class="small">枠満杯で見送り '+skipped+'名分は TP+'+(skipped*5)+' に変換</span>':'')+'</div>'+
   fullCards.map(r=>(r.joined?playerCard(r.p,rosterExtra(r.p)):playerCard(r.p))+(r.joined?'':'<p class="small" style="margin:-4px 0 8px">↪ 枠満杯で見送り（TP+5に変換済み）</p>')).join('')+
   (compactLines.length?'<div class="card"><b>その他の加入選手</b>'+compactLines.map(r=>'<button type="button" class="scout-line" onclick="scoutLineExpand(this,'+r.p.id+')">'+esc(r.p.name)+'（'+(r.p.kind==='P'?'投手':r.p.pos)+'・総合'+overall(r.p)+'）<span class="rarity rarity-'+r.p.rarity+'">'+r.p.rarity+'</span></button>').join('')+'</div>':'')); // 1行表示も button にしてキーボードでフォーカス・展開できるようにする（従来は div のクリック専用だった）
}
function doRealScout(){ // IMP39-22: リアル選手スカウト（800）も確認モーダルを挟む
  if(S.coins<800){toast('コインが足りない！（800必要）');return;}
  {const ownedC=new Set(S.players.filter(p=>p.real).map(p=>p.name+'|'+p.team));const roomBC=S.players.filter(x=>x.kind==='B').length<32, roomPC=S.players.filter(x=>x.kind==='P').length<16;const poolC=REAL_PLAYERS.filter(r=>!ownedC.has(r.name+'|'+r.team)&&(r.pos==='投手'?roomPC:roomBC));
  if(!poolC.length){toast(ownedC.size>=REAL_PLAYERS.length?'実在選手は全員加入済み！ すごいコレクションだ':'登録枠がいっぱいで加入できない（打者32人・投手16人まで）。選手・育成の「戦力外」で枠を空けよう');return;}
  modal('🌟 リアル選手スカウト確認','<div class="center">実在選手を1名獲得する（800コイン）<br><span class="small">所持コイン：'+fmt(S.coins)+' ／ 未加入の候補：'+poolC.length+'名 ／ コレクション：'+ownedC.size+' / '+REAL_PLAYERS.length+' 名</span></div>',null,'やめておく');
  $('modal-body').innerHTML+='<div class="flexrow" style="justify-content:center;margin-top:6px"><button class="btn gold" onclick="doRealScoutExec()">🌟 800コインで獲得する</button></div>';return;}
}
function doRealScoutExec(){
  closeModal();
  if(S.coins<800){toast('コインが足りない！（800必要）');return;}
  const owned=new Set(S.players.filter(p=>p.real).map(p=>p.name+'|'+p.team)); // 重複判定は名前+球団（ヤクルトのオスナ所持でソフトバンクのオスナまで除外しない）
  // 登録枠（打者32人・投手16人）を通常スカウトと同じく尊重する：満杯の種別は抽選対象から外す
  const roomB=S.players.filter(x=>x.kind==='B').length<32, roomP=S.players.filter(x=>x.kind==='P').length<16;
  const pool=REAL_PLAYERS.filter(r=>!owned.has(r.name+'|'+r.team)&&(r.pos==='投手'?roomP:roomB));
  if(!pool.length){toast(owned.size>=REAL_PLAYERS.length?'実在選手は全員加入済み！ すごいコレクションだ':'登録枠がいっぱいで加入できない（打者32人・投手16人まで）。選手・育成の「戦力外」で枠を空けよう');return;}
  settleIdle();S.coins-=800;missionAdd('scout',1); /* IMP40-7 */ sfx('gacha');flash();
  const r=pick(pool);const p=realToPlayer(r);S.players.push(p);removeFromRace(p);
  banner('🌟 実在選手加入！\n'+p.name);sfx('hr');
  S.news.unshift('🌟 実在選手 '+p.name+'（'+p.team+'）が加入！');save();refreshHUD();
  lastScoutHeads={type:'single',title:'<div class="gacha-result">🌟 リアル選手スカウト結果 🌟</div>',id:p.id};
  renderScout('<div class="gacha-result">🌟 リアル選手スカウト結果 🌟</div>'+playerCard(p,rosterExtra(p)));
}
/* --- 球場 --- */
const NEXT_UNLOCK={1:'Lv2で大型ビジョン（ホークスビジョン）が付く！',2:'Lv3で照明塔と開閉式ドーム屋根が付く！',3:'Lv4で大型ビジョンがさらに大きくなる！',4:'Lv5でビジョンの表示が「HAWKS VISION」になり、スタンドの観客も増える！',5:'Lv6で外野フェンスが高くなり、スタンドも拡大！',6:'Lv7でスタンドの観客がさらに増え、球場が賑やかになる！',7:'Lv8でスタンドがさらに大きくなる！',8:'Lv9で球場がほぼ完成形に近づく！',9:'Lv10で伝説の球場が完成する！'}; // 文言は buildStadium の実際の成長と一致させる（段数は Lv5 では増えず、バックネット裏の段数も Lv7 では増えないため、増えるのは観客数とビジョン表示として書き直した）
function renderStadium(){ // IMP35-4: 拡張資金の進捗バー（所持コイン／拡張コスト）を追加（従来は「あと○コイン」の数字だけで貯まり具合が見えなかった）
  const lv=S.stadiumLv,cost=stadiumCost(lv);
  const stars=S.players.filter(p=>p.rarity==='SSR'||p.rarity==='LEGEND').length;
  openPanel('🏟️ 球場：'+STADIUM_NAMES[lv-1]+'（Lv'+lv+'）',
   '<p>拡張するとホームの3D球場が実際に大きく育つ。観客収入（放置収益）とチケット収入が増える。</p>'+
   '<p>現在の毎分収入：<b>'+idleRatePerMin()+'コイン</b>（内訳：球場Lv '+lv*3+' ＋ ファン '+Math.floor(S.fans/600)+' ＋ スター選手 '+stars*2+'） / 収容ファン基盤：'+fmt(S.fans)+'人</p>'+
   (lv>=6?'<p class="small">🧱 フェンスの高さ：Lv'+lv+' の高いフェンスで本塁打は僅かに出にくい（打球の質 -'+((lv-5)*0.35).toFixed(2)+'）。収入とのトレードオフだ。</p>':'<p class="small">🧱 フェンスは標準の高さ（Lv6から高くなり、本塁打が僅かに出にくくなる）。</p>')+
   (lv>=10?'<p><b>最大まで育ちきった伝説の球場！</b></p>':'<p>🔜 次の拡張：'+NEXT_UNLOCK[lv]+'<br>拡張後の毎分収入：<b>'+((lv+1)*3+Math.floor(S.fans/600)+stars*2)+'コイン</b></p><p class="small">拡張資金：<span class="statbar"><i style="width:'+clamp(Math.round(S.coins/cost*100),0,100)+'%"></i></span> '+fmt(Math.min(S.coins,cost))+' / '+fmt(cost)+' コイン</p><div class="flexrow"><button class="btn gold" onclick="upgradeStadium()"'+(S.coins<cost?' disabled':'')+'>拡張する（'+fmt(cost)+'コイン）→ '+STADIUM_NAMES[lv]+'</button></div>'+(S.coins<cost?'<p class="small">あと '+fmt(cost-S.coins)+' コインで拡張できる。</p>':''))+
   '<p class="small">Lv2で大型ビジョン（ホークスビジョン）、Lv3で照明塔と開閉式ドーム屋根が付く。Lvが上がるほどスタンドも大きくなる。</p>'+
   (lv>1?'<div class="card"><b>✅ 解放済みの設備</b><br>'+Object.keys(NEXT_UNLOCK).filter(k=>+k<lv).map(k=>'<span class="small">✔ '+NEXT_UNLOCK[k].replace(/^Lv\d+で/,'').replace(/！$/,'')+'</span>').join('<br>')+'</div>':'<p class="small">まだ拡張設備はない。Lv2で大型ビジョンが付く。</p>')); // 解放済み要素の一覧（H10）
}
function upgradeStadium(){if(S.stadiumLv>=10){toast('球場は最大まで育ちきっている');return;}settleIdle(); // IMP41-18: 関数側にも上限ガードを入れる（表示側だけだと別導線・二重発火で Lv11 になり球場名が undefined 化した） // IMP40-7
  const cost=stadiumCost(S.stadiumLv);
  if(S.coins<cost){toast('コインが足りない！');return;}
  touch();S.coins-=cost;S.stadiumLv++;sfx('level');banner('球場が進化！\n'+STADIUM_NAMES[S.stadiumLv-1]);S.news.unshift('球場が「'+STADIUM_NAMES[S.stadiumLv-1]+'」に進化！');
  checkAch();save();buildStadium();renderStadium();refreshHUD();
}
/* --- 記録 --- */
function renderRecords(){
  // 今季チーム内ランキング（打率は30打席以上が対象）
  const bs=S.players.filter(p=>p.kind==='B'), ps=S.players.filter(p=>p.kind==='P'||p.skill==='二刀流'); // IMP38-9: 投手部門の母集団に二刀流も含める（従来は kind='P' だけで、二刀流の投球成績がランキング・チーム合計から漏れて選手カードと数字が食い違った。starterPool の定義と揃える）
  const top=(arr,fn,fmtFn)=>arr.slice().sort((a,b)=>fn(b)-fn(a)).slice(0,3).map((p,i)=>'<div class="card">'+(i+1)+'位 <b>'+esc(p.name)+'</b> <span class="small">'+fmtFn(p)+'</span></div>').join(''); // 選手名は esc する（復元セーブ経由で < 等が混ざると記録パネルのレイアウトが崩れた。playerCard 側の esc と揃える）
  const abMin=[30,10,1].find(t=>bs.some(p=>p.ss.ab>=t))||30; // 打率ランキングの規定打席：シーズン序盤は30打席到達者がいないため段階的に下げる
  const eraMin=[27,9,3,1].find(t=>ps.some(p=>(p.ss.ip||0)>=t))||27; // 防御率ランキングの規定投球回（アウト数換算）も序盤は段階的に下げる
  const eraHtml=ps.filter(p=>(p.ss.ip||0)>=eraMin).slice().sort((a,b)=>(eraOf(a)||0)-(eraOf(b)||0)) /* IMP39-12/IMP41-9: 共通ヘルパーへ寄せた */.slice(0,3).map((p,i)=>'<div class="card">'+(i+1)+'位 <b>'+esc(p.name)+'</b> <span class="small">防御率 '+eraText(p)+'（投球回'+ipText(p.ss.ip)+'）</span></div>').join(''); // 防御率は小さい順（他の部門と違い昇順）
  // 記録ゼロの部門は「まだ記録なし」を部門ごとに繰り返さず、末尾に1行へまとめる
  const cats=[
   ['打率（'+abMin+'打席以上）',top(bs.filter(p=>p.ss.ab>=abMin),p=>p.ss.ab?p.ss.h/p.ss.ab:0,p=>avgText(p)+'（'+p.ss.h+'安打）')],
   ['本塁打',top(bs.filter(p=>p.ss.hr>0),p=>p.ss.hr,p=>p.ss.hr+'本')],
   ['打点',top(bs.filter(p=>p.ss.rbi>0),p=>p.ss.rbi,p=>p.ss.rbi+'打点')],
   ['盗塁',top(bs.filter(p=>(p.ss.sb||0)>0),p=>p.ss.sb||0,p=>(p.ss.sb||0)+'盗塁')],
   ['奪三振',top(ps.filter(p=>p.ss.k>0),p=>p.ss.k,p=>p.ss.k+'奪三振 / 防御率相当 '+eraText(p))],
   ['勝利',top(ps.filter(p=>(p.ss.w||0)>0),p=>p.ss.w||0,p=>(p.ss.w||0)+'勝'+((p.ss.l)?' '+p.ss.l+'敗':'')+((p.ss.sv)?' '+p.ss.sv+'セーブ':''))], // 投手部門に勝利ランキングも（従来は奪三振だけだった）
   ['防御率（投球回'+ipText(eraMin)+'回以上）',eraHtml], // 規定投球回はアウト数→回換算で正確に（従来は floor で 1アウトでも「1回以上」と表示していた）
  ];
  const leaders='<h3>📊 今季チーム内ランキング</h3>'+
   cats.filter(c=>c[1]).map(c=>'<p class="small" style="margin-top:6px">'+c[0]+'</p>'+c[1]).join('')+
   (cats.some(c=>!c[1])?'<p class="small" style="margin-top:6px">'+cats.filter(c=>!c[1]).map(c=>c[0]).join('・')+'：まだ記録なし</p>':'');
  // 通算ランキング（D2）：選手の career から算出する。在籍選手のみ（引退者は殿堂ノートに残る）
  const cTop=(arr,key,fmtF)=>arr.filter(p=>p.career&&(p.career[key]||0)>0).sort((a,b)=>(b.career[key]||0)-(a.career[key]||0)).slice(0,3).map((p,i)=>'<div class="card">'+(i+1)+'位 <b>'+esc(p.name)+'</b> '+fmtF(p)+'</div>').join('');
  const cHr=cTop(bs,'hr',p=>p.career.hr+'本（通算'+p.career.seasons+'シーズン）'),cK=cTop(ps,'k',p=>p.career.k+'奪三振（通算'+p.career.seasons+'シーズン）');
  const cH=cTop(bs,'h',p=>p.career.h+'安打（通算'+p.career.seasons+'シーズン）'),cRbi=cTop(bs,'rbi',p=>p.career.rbi+'打点（通算'+p.career.seasons+'シーズン）'); // 通算安打・打点も career に積算されているのに従来はランキングに出ていなかった
  const cW=cTop(ps,'w',p=>p.career.w+'勝'+(p.career.l?' '+p.career.l+'敗':'')+'（通算'+p.career.seasons+'シーズン）'),cSv=cTop(ps,'sv',p=>p.career.sv+'セーブ（通算'+p.career.seasons+'シーズン）');
  const pgOf=p=>(p.career.pg!=null?p.career.pg:(p.career.g||0));const cSb=cTop(bs,'sb',p=>p.career.sb+'盗塁（通算'+p.career.seasons+'シーズン）'),cG=ps.filter(p=>p.career&&pgOf(p)>0).sort((a,b)=>pgOf(b)-pgOf(a)).slice(0,3).map((p,i)=>'<div class="card">'+(i+1)+'位 <b>'+esc(p.name)+'</b> '+pgOf(p)+'登板（通算'+p.career.seasons+'シーズン）</div>').join(''); /* IMP43-11: 通算登板のフォールバックは読み取り時に行い、描画処理が選手データを書き換えないようにする（従来は touch なしで S が変わり、保存内容が画面を開いたかどうかに依存していた） */ // IMP41-11: 通算登板は登板専用カウンタ pg で数える（旧セーブは pg 未蓄積のため g で代用） // 通算盗塁・通算登板も career に積算されているのに従来はランキングに出ていなかった
  const careerLeaders=(cHr||cK||cW||cSv||cH||cRbi||cSb||cG)?'<h3>👑 通算ランキング（在籍選手）</h3>'+(cH?'<p class="small" style="margin-top:6px">通算安打</p>'+cH:'')+(cHr?'<p class="small" style="margin-top:6px">通算本塁打</p>'+cHr:'')+(cRbi?'<p class="small" style="margin-top:6px">通算打点</p>'+cRbi:'')+(cSb?'<p class="small" style="margin-top:6px">通算盗塁</p>'+cSb:'')+(cK?'<p class="small" style="margin-top:6px">通算奪三振</p>'+cK:'')+(cW?'<p class="small" style="margin-top:6px">通算勝利</p>'+cW:'')+(cSv?'<p class="small" style="margin-top:6px">通算セーブ</p>'+cSv:'')+(cG?'<p class="small" style="margin-top:6px">通算登板</p>'+cG:''):'';
  // IMP35-2: 今季のチーム合計サマリ（従来は個人ランキングと球団通算だけで、今季のチーム打率・防御率相当がどこにも出なかった）
  const tAb=bs.reduce((s,p)=>s+(p.ss.ab||0),0),tH=bs.reduce((s,p)=>s+(p.ss.h||0),0),tHr=bs.reduce((s,p)=>s+(p.ss.hr||0),0),tRbi=bs.reduce((s,p)=>s+(p.ss.rbi||0),0),tSb=bs.reduce((s,p)=>s+(p.ss.sb||0),0);
  const tIp=ps.reduce((s,p)=>s+(p.ss.ip||0),0),tEr=ps.reduce((s,p)=>s+(p.ss.er||0),0),tK=ps.reduce((s,p)=>s+(p.ss.k||0),0),tW=ps.reduce((s,p)=>s+(p.ss.w||0),0),tSv=ps.reduce((s,p)=>s+(p.ss.sv||0),0);
  const teamSeason=(tAb>0||tIp>0)?'<p class="small">📈 今季チーム合計：打率 '+(tAb?('.'+String(Math.round(tH/tAb*1000)).padStart(3,'0')).replace('.1000','1.000'):'---')+'（安打'+tH+'・本塁打'+tHr+'・打点'+tRbi+'・盗塁'+tSb+'）／防御率相当 '+(tIp?(tEr*9/(tIp/3)).toFixed(2) /* IMP41-9 */:'--')+'（奪三振'+tK+'・'+tW+'勝・'+tSv+'セーブ）</p>':'<p class="small">📈 今季はまだ試合がない（チーム合計は初戦後に表示される）</p>';
  const games=S.career.wins+S.career.losses+S.career.draws,winPct=(S.career.wins+S.career.losses)?rateText(S.career.wins/(S.career.wins+S.career.losses)):'---'; // IMP40-15 // 通算試合数と勝率（H8）
  const ach=ACHS.map(a=>{const got=S.ach.includes(a.id);const pr=ACH_PROG[a.id];return '<div class="card">'+(got?'✅':'🔒')+' <b>'+a.label+'</b> <span class="small">報酬'+a.reward+'コイン</span>'+(!got&&pr?' <span class="small">進捗 '+Math.min(pr[0](),pr[1])+' / '+pr[1]+'</span> <span class="statbar"><i style="width:'+Math.round(clamp(Math.min(pr[0](),pr[1])/pr[1]*100,0,100))+'%"></i></span>':'')+'</div>';}).join('');
  const hof=S.hof.length? S.hof.map(h=>'<div class="card"><img class="portrait-s" alt="'+esc(h.name)+'の似顔絵" src="'+drawPortrait({name:h.name,team:'スターズ',pos:'',kind:'B',meet:50,pow:50,run:50,def:50,vel:50,ctl:50,brk:50,sta:50})+'">👑 <b>'+esc(h.name)+'</b> <span class="small">'+h.year+'年に殿堂入り / '+esc(h.note)+'</span></div>').join(''):'<p class="small">まだ殿堂入り選手はいない。長く活躍した選手が引退すると殿堂入りする。</p>';
  openPanel('📖 記録・殿堂','<p>通算：'+fmt(S.career.wins)+'勝 '+fmt(S.career.losses)+'敗 '+fmt(S.career.draws)+'分（'+fmt(games)+'試合 / 勝率 '+winPct+'）/ 安打'+fmt(S.career.hits)+' / 本塁打'+fmt(S.career.hr)+' / 奪三振'+fmt(S.career.ks)+'<br>リーグ優勝 '+fmt(S.career.titles)+'回 / 日本一 '+fmt(S.career.japan)+'回 / 経過 '+fmt(S.year)+'年</p>'+teamSeason+(S.champYear&&S.champYear.length?'<p class="small">👑 日本一の年：'+S.champYear.map(y=>y+'年目').join('、')+'</p>':'')+leaders+careerLeaders+'<h3>🏅 実績（'+S.ach.length+' / '+ACHS.length+' 達成）</h3>'+ach+'<h3>👑 殿堂入り</h3>'+hof);
}
/* --- ミッション --- */
function renderMissions(){
  ensureMissions();
  const h=S.missions.list.map((m,i)=>'<div class="card'+(!m.claimed&&m.prog>=m.target?' mission-ready':'')+'"><b>'+esc(m.label)+'</b> （'+Math.min(m.prog,m.target)+'/'+m.target+'） <span class="statbar"><i style="width:'+clamp(Math.round(m.prog/m.target*100),0,100)+'%"></i></span> <span class="small">報酬'+m.reward+'コイン</span> '+(m.claimed?'✅ 受取済':(m.prog>=m.target?'<button class="btn mini gold" onclick="claimMission('+i+')">受け取る</button>':'進行中'))+'</div>').join(''); // 受取可能なミッションはカード自体も金色に光らせて見落としを防ぐ
  const claimable=S.missions.list.filter(m=>!m.claimed&&m.prog>=m.target).length;
  openPanel('🎯 今日のミッション',h+(claimable>=2?'<div class="flexrow" style="margin:4px 0 8px"><button class="btn gold" onclick="claimAllMissions()">🎁 受取可能な報酬をまとめて受け取る（'+claimable+'件）</button></div>':'')+(S.missions.list.every(m=>m.claimed)?'<p>🎉 今日のミッションは全て完了！ お疲れさま。明日0時に新しいミッションが届くよ。</p>':'')+'<p class="small">ミッションは毎日0時に新しくなる。'+(()=>{const now=new Date();const mid=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);const dm=Math.max(0,Math.round((mid-now)/60000));return '次の更新まで あと '+Math.floor(dm/60)+'時間'+(dm%60)+'分';})()+'</p>'); // IMP35-5: 次回更新までの残り時間も出す（従来は「毎日0時」とだけあり、あと何時間待てばよいか分からなかった）
}
function claimMission(i){const _md=S.missions&&S.missions.date;ensureMissions();if(!S.missions||S.missions.date!==_md){renderMissions();return;}const m=S.missions.list[i];if(!m||m.claimed||m.prog<m.target)return;touch();m.claimed=true;const rw=(typeof m.reward==='number'&&isFinite(m.reward)&&m.reward>=0)?m.reward:100;addCoins(rw); /* IMP39-11 */sfx('coin');save();renderMissions();refreshHUD();toast('報酬 '+rw+'コイン ゲット！');} // reward が壊れたまま受取に来ても所持コインを壊さない（load 正規化を通らない復元直後などの経路向けの二重ガード）
function claimAllMissions(){ // 受取可能なミッション報酬をまとめて受け取る（従来は1件ずつ押すたびに再描画され、複数件あると手間だった）
  const _md=S.missions&&S.missions.date;ensureMissions();if(!S.missions||S.missions.date!==_md){renderMissions();return;}
  if(!S.missions||!Array.isArray(S.missions.list))return;
  const ready=S.missions.list.filter(m=>!m.claimed&&m.prog>=m.target);
  if(!ready.length){toast('受け取れる報酬はまだない');return;}
  touch();const total=ready.reduce((s,m)=>s+((typeof m.reward==='number'&&isFinite(m.reward)&&m.reward>=0)?m.reward:100),0);ready.forEach(m=>{m.claimed=true;}); // 一括受取の合計も reward の数値ガードを通す（単件受取と揃える）
  addCoins(total);sfx('coin'); /* IMP39-11 */save();renderMissions();refreshHUD();toast('🎁 ミッション報酬 '+ready.length+'件 合計 '+total+'コイン ゲット！');
}
/* --- ヘルプ --- */
function setVol(k,v){if(!S.settings)S.settings={se:1,crowd:1,mute:false};touch();S.settings[k]=parseFloat(v);if(k==='crowd'&&typeof crowdNodes!=='undefined'&&crowdNodes)crowdNodes.gain.gain.value=0.013*crowdMul();save();toast('音量を調整した');} // 観客スライダーは試合中のループ音にも即時反映する（ミュートボタンだけ直っていた残り）
function toggleFx(){if(!S.settings)S.settings={se:1,crowd:1,mute:false};touch();S.settings.fx=S.settings.fx===false?true:false;save();renderSettings();toast(S.settings.fx?'花火 ON':'花火 OFF');} // IMP41-16
function toggleTelop(){if(!S.settings)S.settings={se:1,crowd:1,mute:false};touch();S.settings.telop=S.settings.telop===false?true:false;save();renderSettings();toast(S.settings.telop?'テロップ ON':'テロップ OFF');} // IMP41-16
function settingsHtml(){return '<p>🔊 音量 SE <input type="range" aria-label="効果音の音量" min="0" max="1" step="0.1" value="'+(S.settings?S.settings.se:1)+'" onchange="setVol(\'se\',this.value)"> 観客 <input type="range" aria-label="観客の音量" min="0" max="1" step="0.1" value="'+(S.settings?S.settings.crowd:1)+'" onchange="setVol(\'crowd\',this.value)"></p>'+
  '<p>📳 振動 <button class="btn mini" onclick="toggleVib()">'+((S.settings&&S.settings.vib===false)?'OFF（タップでON）':'ON（タップでOFF）')+'</button></p>'+
  '<p>🎆 勝利の花火 <button class="btn mini" onclick="toggleFx()">'+((S.settings&&S.settings.fx===false)?'OFF（タップでON）':'ON（タップでOFF）')+'</button> <span class="small">花火が重い端末ではOFFがおすすめ</span></p>'+
  '<p>📺 大テロップ <button class="btn mini" onclick="toggleTelop()">'+((S.settings&&S.settings.telop===false)?'OFF（タップでON）':'ON（タップでOFF）')+'</button> <span class="small">本塁打などの大きな演出文字</span></p>'+
  '<p>📢 広告表示 <button class="btn mini" onclick="toggleAds()">'+((S.settings&&S.settings.ads===false)?'OFF（タップでON）':'ON（タップでOFF）')+'</button> <span class="small">ホーム画面のバナー、イニング間のスポンサー表示、試合終了後の広告（3試合に1回まで）</span></p>'+ /* IMP44 */
  '<p class="small">端末の「動きを減らす」設定では振動・花火・バナーは自動で控えめになる。アプリ版 v'+(window.NativeApp?NativeApp.appVersion():'Web')+'</p>';}
function renderSettings(){openPanel('⚙ 設定',settingsHtml());} // IMP41-16: 設定をヘルプ最下部から独立させ、ホームメニューから直接開けるようにした
/* ============================================================
   広告（IMP44）
   自作の広告枠フレームワーク。現在のクリエイティブは自社コンテンツの
   ハウス広告（ゲーム内機能への案内）。実ネットワーク（AdMob / AdSense 等）を
   つなぐ場合は AD_CREATIVES の取得部分をネットワーク側へ差し替え、
   表示位置・頻度制御（Ads 本体）はそのまま使う想定。
   表示場所：ホーム画面のバナー（メニュー下）／イニング間のスポンサー枠／試合終了後のインタースティシャル。
   頻度：イニング間は3回と5回の開始前だけ。インタースティシャルは3試合に1回まで＋前回から2分以上空ける。
   設定（settings.ads）で丸ごと OFF にできる。
   ============================================================ */
const AD_KEY='dreamPennant3D_ads';
const AD_CREATIVES=[
 {icon:'🔍',title:'スカウトで LEGEND を狙え！',body:'30回でSSR以上が確定（天井）。コインを貯めて一気に引くのがコツ。',cta:'スカウトへ',go:function(){renderScout();}},
 {icon:'🏟️',title:'球場を育てると収入アップ',body:'球場Lvが上がると観客収入も増える。Lv3からは開閉式ドームに！',cta:'球場へ',go:function(){renderStadium();}},
 {icon:'🎯',title:'ミッションで毎日コイン',body:'毎日3つのミッション。試合・特訓・スカウトで達成して報酬ゲット。',cta:'ミッションへ',go:function(){renderMissions();}},
 {icon:'💪',title:'特訓でエースを育てよう',body:'TPで能力アップ。覚醒特訓は成功率65%で大きく伸びる！',cta:'選手・育成へ',go:function(){renderRoster();}},
];
let _adState=null,_adBannerIdx=0,_adBannerTimer=null,_adBannerClosed=false;
function adState(){if(_adState)return _adState;try{_adState=JSON.parse(localStorage.getItem(AD_KEY)||'null');}catch(e){_adState=null;}if(!_adState||typeof _adState!=='object')_adState={matches:0,lastInter:0,inter:0};if(typeof _adState.matches!=='number'||!isFinite(_adState.matches))_adState.matches=0;if(typeof _adState.lastInter!=='number'||!isFinite(_adState.lastInter))_adState.lastInter=0;return _adState;}
function adSave(){try{localStorage.setItem(AD_KEY,JSON.stringify(adState()));}catch(e){}}
function adsOn(){return !(S&&S.settings&&S.settings.ads===false);}
function toggleAds(){if(!S.settings)S.settings={se:1,crowd:1,mute:false};touch();S.settings.ads=S.settings.ads===false?true:false;save();renderSettings();if(adsOn())Ads.renderBanner();else{const b=$('home-ad');if(b)b.classList.add('hidden');}toast(S.settings.ads?'広告表示 ON':'広告表示 OFF');} /* IMP44 */
const Ads={
 CLOSE_SEC:3, /* インタースティシャルを閉じられるようになるまでの秒数 */
 creativeHtml:function(c,big){return '<div class="ad-creative'+(big?' big':'')+'"><span class="ad-label">広告</span><div class="ad-icon">'+c.icon+'</div><div class="ad-main"><div class="ad-title">'+c.title+'</div><div class="ad-body">'+c.body+'</div></div>'+(big?'':'<button class="btn mini gold ad-cta" onclick="Ads.go('+AD_CREATIVES.indexOf(c)+')">'+c.cta+'</button>')+'</div>';},
 go:function(i){const c=AD_CREATIVES[i];if(c&&c.go)c.go();},
 renderBanner:function(){const b=$('home-ad');if(!b)return;if(!adsOn()||_adBannerClosed){b.classList.add('hidden');return;}const c=AD_CREATIVES[_adBannerIdx%AD_CREATIVES.length];b.innerHTML=Ads.creativeHtml(c,false)+'<button class="ad-x" aria-label="広告を閉じる" onclick="Ads.closeBanner()">✕</button>';b.classList.remove('hidden');
   if(!_adBannerTimer)_adBannerTimer=setInterval(function(){if($('screen-home').classList.contains('hidden')||_adBannerClosed||!adsOn())return;_adBannerIdx++;Ads.renderBanner();},25000);}, /* ホーム表示中だけ25秒ごとにクリエイティブを回す */
 closeBanner:function(){_adBannerClosed=true;const b=$('home-ad');if(b)b.classList.add('hidden');},
 showInningBreak:function(){ /* IMP45: イニング間だけの非モーダルなスポンサー枠。操作は止めず、表示も短時間で消える */
   if(!adsOn())return false;const box=$('inning-ad');if(!box)return false;const c=AD_CREATIVES[_adBannerIdx++%AD_CREATIVES.length];
   box.innerHTML='<div class="ad-creative inning"><span class="ad-label">広告</span><div class="ad-icon">'+c.icon+'</div><div class="ad-main"><div class="ad-title">'+c.title+'</div><div class="ad-body">'+c.body+'</div></div><span class="ad-break-note">イニング間スポンサー</span></div>';
   box.classList.remove('hidden');const gen=(window._inningAdGen=(window._inningAdGen||0)+1);clearTimeout(box._h);box._h=setTimeout(function(){if(window._inningAdGen===gen)box.classList.add('hidden');},1600);return true;},
 noteMatchEnd:function(){const st=adState();st.matches++;adSave();},
 maybePostMatch:function(){ /* 試合終了後だけ。3試合に1回・前回から2分以上・最初の2試合は出さない。「次の試合へ」経由は _skipPostAd で抑止 */
   if(!adsOn())return;if(window._skipPostAd){window._skipPostAd=false;return;}
   const st=adState();if(st.matches<3||st.matches%3!==0)return;if(Date.now()-(st.lastInter||0)<120000)return;
   st.lastInter=Date.now();st.inter=(st.inter||0)+1;adSave();Ads.showInterstitial();},
 showInterstitial:function(){const c=AD_CREATIVES[Math.floor(Math.random()*AD_CREATIVES.length)];
   modal('📺 広告',Ads.creativeHtml(c,true)+'<div class="center" style="margin-top:8px"><button class="btn gold" onclick="Ads.goFromInter('+AD_CREATIVES.indexOf(c)+')">'+c.cta+'</button></div>',null,'閉じる');
   const okB=$('btn-modal-ok');if(!okB)return;let n=Ads.CLOSE_SEC;if(n<=0){okB.disabled=false;okB.textContent='閉じる';return;} /* 0秒設定なら最初から閉じられる */ okB.disabled=true;okB.textContent='あと'+n+'秒';
   const gen=(window._adGen=(window._adGen||0)+1);
   const iv=setInterval(function(){if(window._adGen!==gen||$('modal').classList.contains('hidden')||($('modal-title')&&$('modal-title').textContent.indexOf('広告')<0)){clearInterval(iv);return;}n--;if(n<=0){clearInterval(iv);okB.disabled=false;okB.textContent='閉じる';}else okB.textContent='あと'+n+'秒';},1000);},
 goFromInter:function(i){window._adGen=(window._adGen||0)+1;closeModal();Ads.go(i);},
};
function toggleVib(){if(!S.settings)S.settings={se:1,crowd:1,mute:false};touch();S.settings.vib=S.settings.vib===false?true:false;save();if($('panel-title')&&$('panel-title').textContent.indexOf('設定')>=0)renderSettings();else renderHelp();toast(S.settings.vib?'振動 ON':'振動 OFF');} // IMP38-14: 振動の ON/OFF 設定（従来は切る手段がなかった）
function exportSave(){ // セーブの書き出し（H17：端末交換で一生分のセーブが消えるのを防ぐ）。ネイティブ prompt は使わずゲーム内モーダルに統一する（H15/H16の流れ。WebViewでは prompt が止まることがある）
  save(); // 書き出し前に最新の進行を保存してから読み直す（従来は localStorage を直接読んでいたため、未保存の変更が含まれない古いセーブをバックアップとして保管してしまう穴があった）
  const raw=localStorage.getItem(SAVE_KEY);if(!raw){toast('セーブデータがない');return;}
  let freshSave=false;try{freshSave=JSON.parse(raw).lastSave===S.lastSave;}catch(_){}
  if(!freshSave){toast('⚠ 最新の状態を保存できなかったため、書き出しを止めた（写真の容量オーバーかも）',4600);return;}
  const done=()=>toast('📤 セーブをコピーした！ メモ帳などに貼って保管してね',4200);
  const showInModal=()=>{modal('📤 セーブの書き出し','<div class="center">下の全文を選択してコピーし、メモ帳などに保管してね。<br><textarea id="export-text" readonly rows="6" style="width:100%;margin-top:6px">'+raw.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</textarea></div>',null,'閉じる');const ta=$('export-text');if(ta){ta.focus();ta.select();}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(raw).then(done).catch(showInModal);
  else showInModal();
}
function importSave(){ // セーブの復元（H17）。貼り付けもゲーム内モーダルのテキスト欄で行う（prompt廃止）
  modal('📥 セーブの復元','<div class="center">バックアップしたセーブデータを貼り付けてね。<br>今のセーブは上書きされる（直前のセーブはバックアップに残るよ）。<br><textarea id="import-text" rows="6" style="width:100%;margin-top:6px" placeholder="ここに貼り付け"></textarea><br><button class="btn gold" onclick="doImportSave()">この内容で復元する</button></div>',null,'やめておく');
}
function doImportSave(){ // 復元の実行：形式を厳しめに検証してから上書きする（選手が文字列等の壊れたデータでも、復元後に起動で落ちないように）
  const el=$('import-text');const raw=el?el.value.trim():'';if(!raw){toast('データが貼られていない');return;}
  try{const d=JSON.parse(raw);
    if(!d||typeof d!=='object'||!Array.isArray(d.players)||!d.players.length||!d.players.every(p=>p&&typeof p==='object'&&typeof p.name==='string'))throw new Error('bad');
    if(typeof d.coins!=='number'||typeof d.tp!=='number'||!isFinite(d.coins)||!isFinite(d.tp)||(d.year!=null&&(typeof d.year!=='number'||!isFinite(d.year)))||(d.gameNo!=null&&(typeof d.gameNo!=='number'||!isFinite(d.gameNo))))throw new Error('bad'); // 数値文字列も弾く（isFinite だけだと素通りし、復元後にコイン加算が文字列連結で壊れた）
    try{const prevImp=localStorage.getItem(SAVE_KEY);if(prevImp&&prevImp!==raw&&prevImp.length<5500000)localStorage.setItem(SAVE_KEY+'_bak',prevImp);}catch(_){}
    localStorage.setItem(SAVE_KEY,raw);toast('📥 セーブを復元した！ 再読み込みする');setTimeout(()=>location.reload(),600);}
  catch(e){toast('⚠ そのデータは読み込めなかった（形式が違うか、壊れているかも）');}
}
function confirmResetSave(){ // データ初期化の確認もゲーム内モーダルに統一する（ネイティブconfirmは使わない）
  modal('⚠ データ初期化の確認','<div class="center">セーブデータを消して、最初からやり直す？<br>この操作は取り消せない。<br><br><button class="btn danger" onclick="doResetSave()">消して最初から</button></div>',null,'やめておく');
}
function restoreCorrupt(){try{const c=JSON.parse(localStorage.getItem(SAVE_KEY+'_corrupt')||'null');if(!c||(!c.main&&!c.bak)){toast('退避データが見つからない');return;}if(c.main)localStorage.setItem(SAVE_KEY,c.main);else if(c.bak)localStorage.setItem(SAVE_KEY,c.bak);toast('📥 退避データからの復元を試す。再読み込みする');setTimeout(()=>location.reload(),600);}catch(e){toast('退避データを読み込めなかった');}} // IMP41-17: 破損時に退避した元データを、通常の load 修復経路へ流して復元を試す
function doResetSave(){localStorage.removeItem(SAVE_KEY);localStorage.removeItem(SAVE_KEY+'_bak');localStorage.removeItem(SAVE_KEY+'_corrupt');location.reload();} // バックアップ側も消す（残すと復旧と紛らわしい）。破損退避（_corrupt）も消す（残すと「最初から」のつもりでも古い破損データが端末に残り続けた）
/* IMP44: 初めての人向けルール説明（フィードバック「ルール説明がないからわからない」を受けて新設。ヘルプ冒頭に常設し、初回はホームのガイドカードからも誘導する） */
const RULES_HTML='<h3 style="margin:2px 0 6px">📖 はじめての人へ（ルールと遊び方）</h3>'+
'<p><b>このゲームの流れ：</b>あなたは球団の監督。試合でコインとTP（特訓ポイント）を稼ぎ、スカウトで選手を集めて特訓で育てる。レギュラーシーズン24試合→上位3チームでクライマックス→勝てば日本シリーズ→オフにドラフト・加齢・引退→次の年へ、を繰り返す一生ループだよ。</p>'+
'<p><b>試合の進み方：</b>試合は<b>6回制</b>。表があなたの守備（投げる側）、裏があなたの攻撃（打つ側）。3アウトで攻守交代し、相手より多く点を取れば勝ち。同点なら延長に入り、延長は無死二塁から始まるタイブレーク。</p>'+
'<p><b>⚾ 投げる側（守備・表）の操作：</b>①球種ボタンを選ぶ（数字キー1〜9でも可）→②狙うコースを3×3マスで選ぶ（任意、もう一度押すと解除）→③メーターが動き出したら金色ゾーンで「🎯 リリース！」（Spaceでも可）。金ゾーンで止めるほど狙い通りの良い球になる。球種は全10種：ストレート（速い真っすぐ）／スライダー（横に曲がる）／カーブ（遅く大きく曲がる）／フォーク・スプリット（手元で落ちる）／シュート・シンカー（利き腕側に食い込む）／カットボール（小さく鋭く曲がる）／チェンジアップ（緩急でタイミングを外す）／ナックル（無回転で揺れる）。投手ごとに投げられる球種は違う。隅を狙うと空振りを奪いやすい反面、芯で捉えられると痛打されやすい。</p>'+
'<p><b>🏏 打つ側（攻撃・裏）の操作：</b>相手投手が投げたら、右下のゾーンに白いボールの到達点が流れる。金のリング（ミートカーソル）を指ドラッグ（矢印キーでも可）で到達点に重ね、ボールが届く瞬間に「🏏 スイング！」（Spaceでも可）。芯で捉えると強い打球に、早いとレフト方向・遅いとライト方向へ流れる。振らずに「見送る」とボール／ストライク判定（Vキー）。「バント」は走者を確実に進める代わりに打球は弱くなる（Bキー）。</p>'+
'<p><b>🧤 守備・捕手の動き：</b>守備は自動で、野手が打球を追って捕球・送球する。捕手はあなたが狙ったコースにミットを構えるので、守備側の操作は実質「球種・コース・リリース精度」の3つ。守備位置は本職優先で自動配置され、本職と違う位置が多いと打たれやすくなる（選手カードに出る位置が本職）。</p>'+
'<p><b>🎯 作戦ボタンの意味：</b>代打＝控えの強打者を打席へ（1試合1回）／代走＝俊足の控えを走者へ（1試合1回）／💨盗塁＝走者が次の塁を狙う（1球に1回、走力で成功率が変わる）／敬遠＝強打者を歩かせて塁を埋める（守備時、次の打席まで再使用不可）／🔄継投＝先発から控え投手へ交代（1試合2回まで）／⏩この回をシミュ・⏭️試合終了までシミュ＝経過を自動で進める／速度＝演出の速さを1〜3倍に切替／📷視点切替＝カメラ変更／棄権＝その試合を敗戦として終える。</p>'+
'<p><b>📊 選手の能力の見方：</b>能力は20〜99で高いほど強い。<b>投手</b>は「球速＝球の速さ（空振りを取りやすい）／制球＝狙ったコースからブレにくい／変化＝変化球のキレ／体力＝疲れ始めるまでの球数」の4つ。<b>打者</b>は「ミート＝バットに当てる力／パワー＝長打・本塁打の力／走力＝足の速さ（盗塁・内野安打）／守備＝守りのうまさ」の4つ。二刀流は両方の能力を持つ。ほかにLv（経験で成長）、調子（±で一時的に上下）、特技（選手ごとの強み。下の「特技の効果」参照）、レア度（N＜R＜SR＜SSR＜LEGEND）がある。選手カードのバーの長さがそのまま強さだよ。</p>';
function openRules(){if(S&&!S.rulesSeen){S.rulesSeen=true;save();}const g=$('home-guide');if(g)g.classList.add('hidden');renderHelp();} /* IMP44: ホームの初回ガイドカードから */
function dismissGuide(){if(S&&!S.rulesSeen){S.rulesSeen=true;save();}const g=$('home-guide');if(g)g.classList.add('hidden');} /* IMP44 */
function renderHelp(){
  if(S&&!S.rulesSeen){S.rulesSeen=true;save();const g=$('home-guide');if(g)g.classList.add('hidden');} /* IMP44: ヘルプを開いたら初回ガイドカードは役目を終える */
  openPanel('？ 遊び方',RULES_HTML+'<p><b>攻撃：</b>投手が投げたら、ボールがホームに届く瞬間に「スイング！」をタップ。ジャストだと強い打球。早いとレフト方向、遅いとライト方向へ流れる。見送ればボール/ストライク判定。キーボードでは Space=スイング／V=見送り／B=バントでも操作できる。守備は数字キーで球種を選び、メーター計測中に Space でリリースできる。</p>'+
  '<p><b>守備：</b>球種を選んで、メーターが金色ゾーンで止まるように「🎯 リリース！」。完璧な投球ほど三振と弱い打球が増える。先発が疲れたら「🔄 継投」で控え投手に交代できる（1試合2回まで）。球種は数字キー（1〜9）でも選べる。</p>'+
  '<p><b>盗塁：</b>攻撃時、走者が一塁/二塁にいて次の塁が空いている時に「💨 盗塁」。成功率は走者の走力で決まる。失敗すると走者がアウトになる。</p>'+
  '<p><b>作戦ボタン：</b>守備時の「敬遠」は強打者との勝負を避けて塁を埋める（次の打席まで再使用できない）。攻撃時の「代走」は俊足の控えを走者に入れる（1試合1回まで）。「代打」は控えの強打者を打席へ送る（1試合1回まで、現打者より十分に強い控えがいる時だけ起用できる）。盗塁は投球と投球の間に、1球につき1回だけ試せる。</p>'+
  '<p><b>相手の作戦と珍プレー：</b>相手も盗塁・送りバント・敬遠・継投をしてくるし、荒れた球は両軍とも死球や暴投になり得る。深い外野フライでは三塁走者がタッチアップする犠牲フライ（打数には数えない）、走者一塁では併殺も起きる。</p>'+
  '<p><b>延長・タイブレークと時短：</b>規定回で同点なら延長に入り、延長は無死二塁のタイブレークで始まる（クライマックス／日本シリーズは決着がつくまで続く）。「⏩ この回をシミュ」「⏭️ 試合終了までシミュ」で経過を飛ばせる。速度ボタンで演出を1〜3倍に切り替え、📷視点切替でカメラを変えられる。</p>'+
  '<p><b>スカウト10連：</b>2700コインで10回まとめて引ける（1回分お得）。天井カウントも10回分進む。</p>'+
  '<p><b>育成・スカウト編：</b>特訓は通常（3TPで1能力+2〜4）のほか、セット特訓（5TP・2能力）、総合特訓（8TP・全能力+1）、覚醒特訓（5TP・成功率65%で大きく上昇）がある。チーム特訓は15TPで全員のランダムな能力+1。キャンプは年1回・500コインで若手3名を強化、トレードも年1回まで。スカウトは30回でSSR以上確定（天井）。登録枠は打者32人・投手16人で、枠満杯の選手はTP+5に変換される。引退時に総合72以上かLv7以上の選手は殿堂入りする。戦力外（リリース）は育成画面の選手カードから（実在選手と主人公、各種別最後の1人は不可）。</p>'+
  '<p><b>特技の効果：</b>パワーヒッター＝打球の質+／安打製造機＝当てる確率+／神の目＝見極め+（相手の空振り誘いも効きにくい）／勝負強い＝終盤の接戦で自他ともに強くなる／サヨナラ男＝最終回の同点・1点差で打撃+／ムードメーカー＝打線全体が繋がりやすい／韋駄天＝盗塁成功率+8%／鉄腕＝疲労開始が30球遅い／奪三振王・豪速球＝空振りを奪いやすい／お化けフォーク＝フォークが特に打ちにくい／変化球の鬼＝フォークが投げられるようになる（変化球のキレで解禁）／守備職人＝チームの守備が締まる／二刀流＝投手としても先発・継投に起用される。</p>'+
  '<p><b>守備位置と狙いコース：</b>スタメンの守備位置は本職優先で自動配置され、本職外が多いと打たれやすくなる（相手も同じ）。守備時は球種の下の3×3で狙うコースを選べる。隅は空振りを奪いやすいが芯で捉えられると痛打、真ん中は打たれやすい。</p>'+
  '<p><b>セーブのバックアップ：</b>端末を替える前に「セーブをコピー」で全文を控えておくと、「セーブを貼り付けて復元」の貼り付け欄から戻せる。形式が違うデータは復元時に弾かれる。</p>'+
  '<div class="flexrow"><button class="btn mini" onclick="exportSave()">📤 セーブをコピー</button><button class="btn mini" onclick="importSave()">📥 セーブを貼り付けて復元</button></div>'+((()=>{try{return localStorage.getItem(SAVE_KEY+'_corrupt')?'<p class="small">⚠ セーブ破損時に退避したデータがあります（自動では上書きされません）。<button class="btn mini" onclick="restoreCorrupt()">退避データから復元を試す</button></p>':'';}catch(e){return '';}})())+ // IMP41-17
  '<p class="small">現在のセーブデータ容量：約 '+Math.round(((localStorage.getItem(SAVE_KEY)||'').length/1024))+'KB（写真を設定すると増える）</p>'+
  '<p><b>一生ループ：</b>24戦シーズン→順位でクライマックス/日本シリーズ→選手の成長・衰え・引退・ドラフト→次の年。球場は稼いだコインで育ち、3Dで大きくなる。放置でも観客収入が貯まる。</p>'+
  '<p><b>稼ぎ方：</b>ヒット・ホームラン・勝利でコイン。スカウト（ガチャ）で LEGEND を狙い、特訓で育てよう。</p>'+
  '<p><b>ミートカーソル（プロスピA式）：</b>投球中、右下のゾーンに白いボールの到達点が流れる。金のリングを指でドラッグして重ねると芯で捉えられる。ゾーンをタップ/クリックで選んでから矢印キーでも動かせる。モーダルやパネルは Esc キーでも閉じられる。</p>'+
  '<p><b>みずほPayPayドーム：</b>球場Lv3から開閉式屋根つきドームに。7回裏は黄色いジェット風船、勝利後は花火。人工芝＋ホークスビジョン＋ホームランテラス再現。</p>'+
  '<p><b>アプリ機能：</b>打撃や勝利で本体が振動、結果の共有、毎朝9時の通知リマインダー、写真は端末のピッカーから選択。</p>'+
  '<p>🔊 音量 SE <input type="range" aria-label="効果音の音量" min="0" max="1" step="0.1" value="'+(S.settings?S.settings.se:1)+'" onchange="setVol(\'se\',this.value)"> 観客 <input type="range" aria-label="観客の音量" min="0" max="1" step="0.1" value="'+(S.settings?S.settings.crowd:1)+'" onchange="setVol(\'crowd\',this.value)"> <span class="small">アプリ版 v'+(window.NativeApp?NativeApp.appVersion():'Web')+'</span></p>'+ // IMP35-9: 音量スライダーに aria-label を付ける（従来は隣のテキストだけが頼りで、読み上げではどちらの音量か分からなかった）
  '<p><button class="btn mini gold" onclick="renderSettings()">⚙ 設定をまとめて開く（音量・振動・演出）</button></p>'+ // IMP41-16: ヘルプからも独立設定パネルへ直接行けるようにする
  '<p>📳 振動 <button class="btn mini" onclick="toggleVib()">'+((S.settings&&S.settings.vib===false)?'OFF（タップでON）':'ON（タップでOFF）')+'</button> <span class="small">端末の「動きを減らす」設定では振動・花火・バナーは自動で控えめになる</span></p>'+ // IMP38-14: 振動トグルをヘルプ（設定置き場）に足す
  '<p class="small">自作明記：3D球場・選手モデル、試合ロジック、育成/シーズン/ガチャ等のシステムは全て自作コード。ライブラリは Three.js、フォントは M PLUS 系を使用。似顔絵は特徴を寄せた自作イラスト（写真ではない）。</p>'+
  '<button class="btn mini danger" onclick="confirmResetSave()">データを消して最初から</button>');
}

/* ============================================================
   試合エンジン
   ============================================================ */
let M=null;
const INN_DEFAULT=6;
let lastForcedIds=[]; // 人数不足で故障を押して出場している選手（D6：明示用）
function assignPositions(lineup){ // 守備位置の割り当て（C2）：本職を優先し、余りはDH。戻り値 {assign:{id:位置名}, mismatch:本職外の人数}
  const POS=['捕手','一塁','二塁','三塁','遊撃','左翼','中堅','右翼'];
  const assign={},used=new Set();let mismatch=0;
  POS.forEach(pos=>{
    const cand=lineup.filter(p=>!used.has(p.id)&&p.pos===pos).sort((a,b)=>overall(b)-overall(a))[0];
    if(cand){assign[cand.id]=pos;used.add(cand.id);}
  });
  POS.forEach(pos=>{
    if(Object.values(assign).includes(pos))return;
    const cand=lineup.filter(p=>!used.has(p.id)).sort((a,b)=>(b.def-a.def)||(overall(b)-overall(a)))[0];
    if(cand){assign[cand.id]=pos;used.add(cand.id);mismatch++;}
  });
  lineup.forEach(p=>{if(!used.has(p.id))assign[p.id]='DH';});
  return {assign,mismatch};
}
function buildLineup(){
  let bs=S.players.filter(p=>p.kind==='B'&&!(p.inj>0)).sort((a,b)=>overall(b)-overall(a));
  let forced=false;
  if(bs.length<9){bs=S.players.filter(p=>p.kind==='B').sort((a,b)=>overall(b)-overall(a));forced=true;} // 人数不足時のみ故障者も使う
  bs=bs.slice(0,9);
  if(!bs.length){const em=genPlayer('B','R',0);em.name='助っ人 '+em.name;em.temp=true;bs=[em];}
  // 4番はパワー最強
  const four=bs.reduce((a,b)=>b.pow>a.pow?b:a,bs[0]);
  const rest=bs.filter(p=>p!==four);
  const lineup=[rest[0],rest[1],rest[2],four,rest[3],rest[4],rest[5],rest[6],rest[7]].filter(Boolean);
  // 人数が足りない時は同一選手を重複させず、助っ人（育成選手）で埋める
  while(lineup.length<9){const em=genPlayer('B','N',0);em.name='助っ人 '+em.name;em.temp=true;lineup.push(em);}
  lastForcedIds=forced?lineup.filter(p=>(p.inj||0)>0).map(p=>p.id):[];
  return lineup;
}
function pitOverall(p){return Math.round((p.vel+p.ctl+p.brk+p.sta)/4);} // 投手としての総合力（投手・二刀流共通）
function starterPool(){ // 先発候補：投手＋特技「二刀流」の打者
  return S.players.filter(p=>p.kind==='P'||p.skill==='二刀流');
}
function myStarter(){
  const all=starterPool().sort((a,b)=>pitOverall(b)-pitOverall(a));
  const healthy=all.filter(p=>!(p.inj>0)); // 故障中の投手を先発にしない
  const ps=healthy.length?healthy:all;
  if(!ps.length){const ck=S.year+'|'+S.phase+'|'+S.gameNo+'|'+S.players.length;if(!window._tempStarter||window._tempStarter._ck!==ck){const em=genPlayer('P','R',0);em.name='助っ人 '+em.name;em.temp=true;em._ck=ck;window._tempStarter=em;}return window._tempStarter;} // 先発候補が1人もいない異常セーブでも試合開始で落ちないように（打線側の助っ人と同じ考え方。通常のプレイでは到達しない）
  if(S.phase==='cs'||S.phase==='js')return ps[0]; // 短期決戦はローテーションでなくエースが先発する（E15）
  // 休養不足の先発は僅かに不利（E16：前回登板からの間隔が短いと序盤から疲労気味）
  return ps[(S.gameNo-1)%ps.length]||ps[0];
}
function cpuTeamGen(teamDef,strBonus){
  // 実在チーム：その球団の実在選手で打線と投手を組む（足りない分は同水準の控え選手で補充）
  const bonus=(strBonus||0)+Math.min(S.year*0.8,14); // 年次ボーナスに上限を付ける（スカウト/ドラフトの上限方針と揃え、後年に相手全員が99級になるのを防ぐ）
  const reals=REAL_PLAYERS.filter(r=>teamDef.realTeam==='MLB'?r.mlb:r.team===teamDef.realTeam);
  const rb=reals.filter(r=>r.kind==='B').sort((a,b)=>(b.meet+b.pow)-(a.meet+a.pow));
  const rp=reals.filter(r=>r.kind==='P').sort((a,b)=>(b.vel+b.ctl+b.brk)-(a.vel+a.ctl+a.brk));
  const avgB=rb.length?rb.reduce((s,r)=>s+r.meet+r.pow,0)/rb.length/2:60;
  const batters=rb.slice(0,9).map(r=>Object.assign({},r,{team:r.team}));
  while(batters.length<9){const g={name:pick(SURNAMES)+' '+pick(FIRSTNAMES),team:teamDef.realTeam,pos:'控え',kind:'B',real:false,meet:clamp(Math.round(avgB+rf(-9,7)),30,95),pow:clamp(Math.round(avgB+rf(-9,9)),30,95),run:ri(40,80),def:60,vel:50,ctl:50,brk:50,sta:60};batters.push(g);}
  const rpS=rp.filter(r=>r.sta>=70);const rpUse=rpS.length?rpS:rp; /* IMP43-6: 先発ローテーションと短期決戦のエース選定は体力70以上の投手に絞る（マルティネス・岩崎・栗林・オスナ等の抑えが先発で投げ続けていた。該当なしの球団は全員へフォールバック。抑えは reliever 側では従来どおり現れる） */
  const pitcher=rp.length?Object.assign({},(S.phase==='cs'||S.phase==='js')?rpUse.slice().sort((a,b)=>(b.vel+b.ctl+b.brk+b.sta)-(a.vel+a.ctl+a.brk+a.sta))[0]:rpUse[(S.gameNo-1)%rpUse.length]):{name:pick(SURNAMES)+' '+pick(FIRSTNAMES),team:teamDef.realTeam,kind:'P',real:false,vel:80,ctl:75,brk:75,sta:80,meet:35,pow:35,run:45,def:60}; // 短期決戦は相手もエース（E15）
  if(pitcher.real)pitcher.skill=REAL_SKILLMAP[pitcher.name]||null; // 相手投手にも特技を持たせる（お化けフォーク等を判定に使う）
  batters.forEach(b=>{if(b.real)b.skill=REAL_SKILLMAP[b.name]||null;});
  ['vel','ctl','brk'].forEach(k=>{pitcher[k]=clamp(Math.round(pitcher[k]+bonus),25,99);});pitcher.sta=clamp(Math.round(pitcher.sta+bonus*0.5),25,99);
  batters.forEach(b=>{b.meet=clamp(Math.round(b.meet+bonus*0.6),25,99);b.pow=clamp(Math.round(b.pow+bonus*0.6),25,99);b.run=clamp(Math.round(b.run+bonus*0.3),25,99);b.def=clamp(Math.round(b.def+bonus*0.3),25,99);}); /* IMP43-5: 走力・守備にも控えめ（0.3倍）に年次ボーナスを掛ける（従来は打撃・投球だけ伸び、後年ほど自軍の盗塁・走塁が相対的に有利へ寄り続けていた。補充打者も同じ forEach の対象なので同時に揃う） */
  batters.forEach((b,i)=>{if(b.id==null)b.id='cpu'+i;}); // 守備位置の割り当て用に一時IDを振る
  const fa=assignPositions(batters);
  const str=Math.round(batters.reduce((s,b)=>s+(b.meet+b.pow)/2,0)/9);
  let reliever=null; // 相手の控え投手（E13：相手も継投する）
  if(rp.length>1){for(let off=0;off<rp.length;off++){const cand0=rp[(S.gameNo+off)%rp.length];if(cand0.name!==pitcher.name){reliever=Object.assign({},cand0);break;}}if(reliever){if(reliever.real)reliever.skill=REAL_SKILLMAP[reliever.name]||null;['vel','ctl','brk'].forEach(k=>{reliever[k]=clamp(Math.round(reliever[k]+bonus),25,99);});reliever.sta=clamp(Math.round(reliever.sta+bonus*0.5),25,99);}} // 継投投手は先発と別人を選ぶ（従来のローテーション式だと短期決戦で先発＝継投になることがあった）
  return {name:teamDef.name,short:teamDef.short,color:teamDef.color,batters,pitcher,reliever,str,fieldAssign:fa.assign,defMismatch:fa.mismatch};
}
const REAL_SKILLMAP={'大谷翔平':'二刀流','千賀滉大':'お化けフォーク','周東佑京':'韋駄天','スキーンズ':'豪速球','今井達也':'奪三振王','ジャッジ':'パワーヒッター','村上宗隆':'パワーヒッター','近藤健介':'安打製造機','菊池涼介':'守備職人','山本由伸':'勝負強い','佐々木朗希':'豪速球','源田壮亮':'守備職人','近本光司':'韋駄天'};
function realToPlayer(r){
  const ov=r.kind==='P'?(r.vel+r.ctl+r.brk+r.sta)/4:(r.meet+r.pow+r.run+r.def)/4;
  const p={id:uidC++,name:r.name,team:r.team,age:ri(21,33),kind:r.kind,rarity:ov>=86?'SSR':ov>=78?'SR':'R',
    meet:r.meet,pow:r.pow,run:r.run,def:r.def,vel:r.vel,ctl:r.ctl,brk:r.brk,sta:r.sta,
    lv:1,exp:0,potential:ov>=85?'S':'A',skill:REAL_SKILLMAP[r.name]||(Math.random()<0.3?pick(SKILLS):null),
    ss:{ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,g:0,l:0,sv:0,pg:0},career:{ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,l:0,sv:0,g:0,pg:0,seasons:0},retired:false,real:true,pos:r.pos,no:NUMBERS[r.name]};
  if(p.name==='大谷翔平'){p.vel=97;p.ctl=84;p.brk=88;p.sta=82;} // 二刀流：投手としての実能力も持つ（公知の目安）
  return p;
}
let _nextOppCache=null; // 次戦の相手チームは1回だけ生成して使い回す（生成には控え選手のランダム補充が含まれるため、プレビューを出すたびに作り直すとホーム/シーズン画面/実際の試合で総合力や顔ぶれが食い違っていた）
function nextOppInfo(){
  const key=S.year+'|'+S.phase+'|'+S.gameNo;
  if(_nextOppCache&&_nextOppCache.key===key)return _nextOppCache;
  let oppDef,bonus=0,label='';
  if(S.phase==='cs'){oppDef=pick(CPU_TEAMS);bonus=7;label='クライマックス・ファイナル';}
  else if(S.phase==='js'){oppDef=WORLD_TEAM;bonus=9;label='日本シリーズ改め 世界一決定戦';}
  else{oppDef=CPU_TEAMS[(S.gameNo-1)%CPU_TEAMS.length];label='シーズン第'+S.gameNo+'戦';}
  _nextOppCache={key,oppDef,bonus,label,opp:cpuTeamGen(oppDef,bonus)};
  S.nextOpp=_nextOppCache;touch(); // 生成済みの相手はセーブにも残す（従来はメモリ上だけだったため、アプリ再起動で再生成され、プレビューと実際の試合で相手の総合力・控え・CSでは相手自体が変わり得た）
  return _nextOppCache;
}
function startMatch(){
  closePanel();
  if(S.phase==='draft'){openDraft();return;}
  const oi=nextOppInfo(),oppDef=oi.oppDef,label=oi.label;
  M={phase:S.phase,label,oppDef,opp:JSON.parse(JSON.stringify(oi.opp)),_oppStarterName:oi.opp.pitcher.name,lineup:buildLineup(),starter:myStarter(),
     inning:1,half:'top',outs:0,balls:0,strikes:0,bases:[null,null,null],score:{me:0,cpu:0},
     li:0,ci:0,busy:false,ballLive:false,ballP:0,swungEarly:false,finished:false,
     pa:{},cpuPa:{},steals:{},pit:{outs:0,k:0,er:0},teamHits:0,teamHr:0,teamXbh:0,teamK:0,teamEr:0,fever:0,feverCoins:0,feverDraws:0,challenge:null,maxInn:INN_DEFAULT,lines:{me:[],cpu:[]},gameStats:{},oppPitches:0,myPitches:0,pinchUsed:false,relieved:0,_usedPitchers:[]};
  const faMine=assignPositions(M.lineup);M.fieldAssign=faMine.assign;M.defMismatch=faMine.mismatch; // 守備位置の割り当て（C2）
  const restGap=S.gameNo-(M.starter.lastPitGame||-99);M.restFatigue=(restGap>=0&&restGap<=1&&S.phase==='season')?15:0; // 先発の休養（E16）。restGap が負（年越し残り等）の時は休養不足にしない負数ガードも併せて入れる
  const forcedNote=lastForcedIds.length?'<br>🩹 人数不足のため故障を押して出場：'+M.lineup.filter(p=>lastForcedIds.includes(p.id)).map(p=>esc(p.name)).join('、'):'';
  const restNote=M.restFatigue?'<br>💤 先発は中'+(restGap-1)+'日で休養不足（疲労が早めに来る）':(M.starter.lastPitGame?' <span class="small">（先発の前回登板：第'+Math.floor(M.starter.lastPitGame)+'戦）</span>':'');
  const lineupHtml='<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;text-align:left;margin-top:8px;font-size:13px;line-height:1.5"><div><b>📋 自軍スタメン（守備）</b><br>'+M.lineup.map((p,i)=>(i+1)+'番 '+esc(p.name)+'（'+esc(M.fieldAssign[p.id]||p.pos)+'）').join('<br>')+'</div><div><b>相手打線</b><br>'+M.opp.batters.map((p,i)=>(i+1)+'番 '+esc(p.name)+'（'+esc(M.opp.fieldAssign[p.id]||p.pos)+'）').join('<br>')+'</div></div>'; // 両軍のスタメンと守備位置を試合前に確認できる（N36/N37）。2列でモーダルの縦を圧迫しない。選手名は esc する（他画面と揃える） // IMP38-7: 守備位置も esc する（従来は位置だけ素通しで、打者カード側の esc 済み表示と非対称だった）
  const defNote=M.defMismatch?'<br>🧤 守備は本職外 '+M.defMismatch+' 人（守備がやや不安定）':'<br>🧤 守備は全員本職で鉄壁！';
  const myRelief=starterPool().filter(p=>p!==M.starter&&!(p.inj>0)).sort((a,b)=>pitOverall(b)-pitOverall(a))[0]; // IMP37-6: 自軍の継投候補（先発以外・故障中を除く最上位。reliefPitch の候補選びと同じ土俵）
  modal('⚾ 試合開始：'+esc(label),'<div class="center">対戦相手：<b>'+esc(M.opp.name)+'</b>（総合力 '+M.opp.str+'）<br>先発投手：<b>'+esc(M.starter.name)+'</b>（投手総合'+pitOverall(M.starter)+(M.starter.kind==='B'?'・打撃総合'+overall(M.starter):'')+'）<br>相手先発：<b>'+esc(M.opp.pitcher.name)+'</b>（球速目安 約'+Math.round(118+M.opp.pitcher.vel*0.42)+'km/h'+(M.opp.pitcher.skill?'・特技：'+esc(M.opp.pitcher.skill):'')+'）<br>自軍先発の持ち球：'+myPitches().map(x=>x.label).join('・')+'<br>相手先発の持ち球：'+pitchPoolFor(M.opp.pitcher).map(x=>x.label).join('・')+'<br>相手控え投手：'+(M.opp.reliever?('<b>'+esc(M.opp.reliever.name)+'</b>（球速目安 約'+Math.round(118+M.opp.reliever.vel*0.42)+'km/h）'):'なし（先発が投げ切る）')+'<br>自軍控え投手：'+(myRelief?('<b>'+esc(myRelief.name)+'</b>（投手総合'+pitOverall(myRelief)+'）'):'なし（先発が投げ切る）')+'<br>相手打線の軸：'+M.opp.batters.slice().sort((a,b)=>(b.meet+b.pow)-(a.meet+a.pow)).slice(0,3).map(b=>esc(b.name)+'（ミート'+b.meet+'・パワー'+b.pow+'）').join('、')+((S.rival&&M.opp.pitcher&&M.opp.pitcher.name===S.rival)?'<br>🔥 相手先発は宿敵 '+esc(S.rival)+'！ 勝てばボーナス+100':'')+forcedNote+defNote+restNote+lineupHtml+'<br><br>何回制で戦う？（長いほど報酬UP）<br><span class="small">OKを押すと6回制で始まる</span></div>',
   ()=>{if(M&&!M.begun)beginMatch(6);});
  modalBackSafe=true; // 戻る操作では試合を始めない（A12）
  $('modal-body').innerHTML+='<div class="flexrow" style="justify-content:center;margin-top:6px"><button class="btn" onclick="beginMatch(3)">3回（サクッと）</button><button class="btn gold" onclick="beginMatch(6)">6回（おすすめ）</button><button class="btn" onclick="beginMatch(9)">9回（本格派）</button><button class="btn sub" onclick="cancelMatchStart()">やめる</button></div>';
}
function doForfeit(){ // 棄権の実行（確認モーダル内のボタンから）。結果モーダルを出す前に確認モーダルを閉じる
  if(!M||M.finished||M.busy)return; // 投球・打球の処理中は棄権を受け付けない（飛翔中 tween の完了コールバックと競合し、終了済み試合へ結果が後書きされるレースの二重ガード。モーダルは開いたままになるので、処理が終われば押し直せる）
  $('modal').classList.add('hidden');modalCb=null;modalBackSafe=false;
  M._forfeited=true;finishMatch();
}
function cancelMatchStart(fromBack){ // 試合開始モーダルのキャンセル経路（A12）
  if(!fromBack){$('modal').classList.add('hidden');modalCb=null;modalBackSafe=false;}
  if(M&&!M.begun)M=null;
  showHome();
}
function beginMatch(inn){
  if(!M||M.begun)return; // 試合開始モーダルをキャンセル済み（M=null）のまま呼ばれても落ちない（読込待ちの間隔タイマー経由で実際に発生していた）
  cmtLog=[];M.highlights=[];window._cmtLogMode=false;const clb=$('btn-cmtlog');if(clb&&typeof clb.setAttribute==='function'){clb.setAttribute('aria-pressed','false');clb.textContent='📜 実況ログ';} // IMP38-16: 試合ごとに実況ログとハイライトをリセットする
  if(!EXT.ready&&!EXT.failed&&!M._extWaited&&window.THREE&&THREE.GLTFLoader){ // 外部3Dモデルの読み込み待ち（最大8秒で従来モデルにフォールバック）。待ちは1回だけ：ロードがハングして EXT.failed も立たない場合、8秒後も同条件で再入して無限リトライになっていた
    toast('🎨 3Dモデル読み込み中…');const t0=Date.now();const mRef=M;if(M._extIv)clearInterval(M._extIv);
    const iv=setInterval(()=>{if(M!==mRef||!M||M.begun){clearInterval(iv);return;}if(EXT.ready||EXT.failed||Date.now()-t0>8000){clearInterval(iv);M._extWaited=true;beginMatch(inn);}},250);M._extIv=iv;return;}
  M.begun=true;S.matchLive={phase:S.phase,gameNo:S.gameNo,year:S.year};save(); // IMP40-3: 試合中フラグを永続化する（終了せずに閉じたら load 側で敗戦精算される）
  try{if(window.NativeApp)NativeApp.keepAwake(true);}catch(e){}
  if(!S.tutoDone&&!S.tutoDef){S.tutoDef=true;if(S.tutoBat)S.tutoDone=true;save();const mRef=M;setTimeout(()=>{if(M===mRef&&!M.finished)toast('📖 守備：球種→メーターを金ゾーンで止めてリリース！',3600);},600);} // IMP40-14: 案内は守備編・打撃編を別々に済みにする（開始直後に一括で済みになり、打撃案内が守備の途中で流れていた）
  M.maxInn=inn;M.challenge=pickMatchChallenge(inn); /* IMP45: 試合ごとの短期目標 */
  $('modal').classList.add('hidden');modalCb=null;modalBackSafe=false;
  $('hud-season').style.visibility='hidden';
  $('screen-home').classList.add('hidden');$('screen-panel').classList.add('hidden');$('screen-game').classList.remove('hidden');
  S._night=S.stadiumLv>=3&&Math.random()<0.5;buildStadium();setCam('bat');startCrowd();
  say('実況：'+esc(M.label)+'、'+esc(M.opp.name)+'戦、プレイボール！ 先発は'+esc(M.starter.name)+'！');
  updateSB();later(nextPA,800);
  if(M.challenge)setTimeout(()=>{if(M&&!M.finished)toast('🎯 試合チャレンジ：'+M.challenge.label+'（報酬'+M.challenge.reward+'コイン）',3600);},900); /* IMP45 */
}
let cmtLog=[]; // IMP38-16: 実況の履歴（最新60件）。say は表示を上書きするため、振り返り用に別途貯める
function say(html){const c=$('commentary');if(window._cmtLogMode){c.innerHTML=c.innerHTML?c.innerHTML+'<br>'+html:html;}else c.innerHTML=html;c.scrollTop=c.scrollHeight;const t=String(html).replace(/<[^>]+>/g,'').trim();if(t){cmtLog.push(t);if(cmtLog.length>60)cmtLog.shift();}} // 実況が溜まったら最新行が見えるよう末尾へ自動スクロール。ログ表示中は上書きせず追記する
function updateSB(){
  if(typeof M!=='undefined'&&M&&!M.finished){const _sc=M.score.me+'-'+M.score.cpu;if(M._sbScore!=null&&M._sbScore!==_sc){const _lead=M.score.me>M.score.cpu?'リード':M.score.me<M.score.cpu?'ビハインド':'同点';cmtLog.push('📊 '+M.inning+'回'+(M.half==='top'?'表':'裏')+'、スコア あなた '+M.score.me+' - '+M.score.cpu+' 相手（'+_lead+'）');if(cmtLog.length>60)cmtLog.shift();}M._sbScore=_sc;} // IMP41-15: 得点が動いた節目だけスコア要約を実況ログへ残す（読み上げ・振り返りで「今何対何か」を追えるように。通常の打席では残さない）
  if(!M)return;
  $('sb-teams').innerHTML='<div class="sb-row"><i class="sb-chip cpu"></i><span class="sb-name">'+esc(M.opp.short)+'</span><span class="sb-score">'+M.score.cpu+'</span></div><div class="sb-row me-row"><i class="sb-chip me"></i><span class="sb-name">⭐あなた</span><span class="sb-score">'+M.score.me+'</span></div>';
  $('sb-inning').textContent=M.inning+'回'+(M.half==='top'?'表（守備）':'裏（攻撃）');
  $('sb-outs').textContent='アウト '+'●'.repeat(clamp(M.outs||0,0,3))+'○'.repeat(Math.max(0,3-(M.outs||0))); // outsが3超でも repeat(負数) で例外にならないようクランプ（ボール/ストライク側と揃える）
  $('sb-outs').className=M.outs===2?'cnt-o':''; // 2アウト（ツーアウト）時は赤色で警告
  $('sb-count').innerHTML='<span class="cnt-b">B'+'●'.repeat(clamp(M.balls||0,0,4))+'○'.repeat(Math.max(0,4-(M.balls||0)))+'</span> <span class="cnt-s">S'+'●'.repeat(clamp(M.strikes||0,0,3))+'○'.repeat(Math.max(0,3-(M.strikes||0)))+'</span>'; // アウトは sb-outs で別表示するため O は付けない（二重表示防止）
  if(M.lines){const doneCpu=(M.half==='bottom'?M.inning:M.inning-1),doneMe=M.inning-1; // 終了済みの回は無得点でも「0」と出す（従来は得点した回しか記録されず、終わった回まで「·」になっていた）
    let h1=(M.opp.short||'相手')+' ',h2='あなた ';for(let i=0;i<Math.max(M.maxInn,M.inning);i++){h1+=(M.lines.cpu[i]==null?(i<doneCpu?0:'·'):M.lines.cpu[i])+' ';h2+=(M.lines.me[i]==null?(i<doneMe?0:'·'):M.lines.me[i])+' ';}
    $('sb-lines').textContent=h1+' R'+M.score.cpu+' H'+(M.cpuHits||0)+'\n'+h2+' R'+M.score.me+' H'+M.teamHits;}
  // 盗塁・代打ボタンの可否を状況に合わせて切り替える（押せない理由を目で分かるように）
  const busyBlock=!!(M.busy||M.ballLive||meterActive); // 投球中は作戦ボタンも無効表示にする（スイング系だけ無効で、押せるのにトーストだけ出る不揃いを解消）
  const stFrom=(M.bases[1]&&!M.bases[2])?1:(M.bases[0]&&!M.bases[1])?0:-1;
  const stBtn=$('btn-steal');if(stBtn)stBtn.disabled=busyBlock||!(M.half==='bottom'&&!M.finished&&stFrom>=0&&typeof M.bases[stFrom]==='number'); // タイブレークの自動走者（true）しか走者がいない時は盗塁自体できないので無効にする
  const _sbT=sbCandTexts(); // IMP42-11: 候補名は打席キーでメモ化した結果を使う（計算は sbCandTexts 側）
  const phBtn=$('btn-pinch');if(phBtn){phBtn.disabled=!!(M.pinchUsed||M.half!=='bottom'||M.finished||busyBlock);
    phBtn.textContent=_sbT.ph;}
  const prBtn2=$('btn-pinchrun');if(prBtn2){
    const prFrom=pinchRunFrom(); // 対象走者は pinchRun 本体と同じ選択（実在走者のみ・二塁→一塁→三塁）で特定する
    const prRid=prFrom>=0?M.bases[prFrom]:null;
    const prPhantom=false; // pinchRunFrom が実在走者だけを返すため、仮走者が理由で押せなくなることはなくなった（塁に仮走者しかいない時は prFrom=-1 で無効になる）
    prBtn2.disabled=!!(M.pinchRunUsed||M.half!=='bottom'||M.finished||prFrom<0||prPhantom||busyBlock);
    prBtn2.textContent=_sbT.pr;} // IMP42-11: 代走候補名もメモ化側で計算する
  const rBtn=$('btn-relief');if(rBtn){const rLeft=2-(M.relieved||0);
    rBtn.textContent=_sbT.rl; // IMP42-11: 継投候補名もメモ化側で計算する
    rBtn.disabled=rLeft<=0||!!M.finished||M.half!=='top'||busyBlock;} // 攻撃中は継投できないのでボタン自体も無効化する（従来は押せそうに見えて無反応だった）
  const ibbB=$('btn-ibb');if(ibbB)ibbB.disabled=!!(M._ibbLock||M.finished||busyBlock); // 敬遠ロック中はボタンも無効表示にする
  const simHB=$('btn-sim-half'),simGB=$('btn-sim-game');if(simHB)simHB.disabled=busyBlock||!!M.finished;if(simGB)simGB.disabled=busyBlock||!!M.finished; // 終了済みの試合ではシミュボタンも無効表示にする（棄権ボタンは終了時に無効化されていたのに、シミュだけ押せそうに見えて無反応だった不揃いの解消）
  const qBtn=$('btn-quit-game');if(qBtn)qBtn.disabled=busyBlock||!!M.finished; // 投球・打球の飛翔中は棄権も受け付けない（終了済み試合への後書き防止と二重化） // シミュ系ボタンも投球中は無効表示にする（関数の入口ガードと二重化）
  const mask=(M.bases[0]?1:0)|(M.bases[1]?2:0)|(M.bases[2]?4:0);
  $('sb-bases').innerHTML='<span class="bs-wrap"><i class="bs-d b2'+(M.bases[1]?' on':'')+'"></i><i class="bs-d b1'+(M.bases[0]?' on':'')+'"></i><i class="bs-d b3'+(M.bases[2]?' on':'')+'"></i></span>'+(mask===0?' 空':mask===7?' 満塁':'');
  const baseNames=['一塁','二塁','三塁'].filter((_,bi)=>M.bases[bi]);
  const sbSit=$('sb-situation');if(sbSit&&typeof sbSit.setAttribute==='function')sbSit.setAttribute('aria-label',M.inning+'回'+(M.half==='top'?'表、守備':'裏、攻撃')+'、'+(M.outs||0)+'アウト、ボール'+(M.balls||0)+'、ストライク'+(M.strikes||0)+'、走者'+(baseNames.length?baseNames.join('・'):'なし')+'、スコア あなた'+M.score.me+'点 対 相手'+M.score.cpu+'点'); // IMP38-12: スコアボードの状況を文章でも読み上げられるようにする（従来は ●○ 記号と塁ダイヤの図形だけで、読み上げでは状況が分からなかった）
  {const ch=$('sb-challenge');if(ch)ch.textContent=M.challenge?('🎯 '+M.challenge.label+' '+Math.min(challengeProgress(),M.challenge.target)+'/'+M.challenge.target):'🎯 試合チャレンジ';const ff=$('sb-fever-fill');if(ff)ff.style.width=clamp(Math.round(M.fever||0),0,100)+'%';const ft=$('sb-fever-text');if(ft)ft.textContent='🔥熱狂 '+Math.floor(M.fever||0)+'%'+(M.feverCoins?'（+'+M.feverCoins+'）':'');} /* IMP45 */
  if(boardCtx)drawBoard(M.opp.short+' '+M.score.cpu+' - '+M.score.me+' あなた',M.inning+'回'+(M.half==='top'?'表':'裏')+' アウト'+M.outs); // 3Dビジョンにもアウトカウントを表示
}
let _sbMemo={key:'',v:null};
function sbCandTexts(){ // IMP42-11: 代打・代走・継投の候補名は「打席・登板・使用済み・走者」が変わる時だけ再計算する（従来は updateSB のたび＝1球ごとに filter+sort を3組繰り返していた）
  const prFrom=(typeof pinchRunFrom==='function'&&M)?pinchRunFrom():-1;
  const key=[M?M.inning:'',M?M.half:'',M?M.li:'',M?M.ci:'',M&&M.pinchUsed?1:0,M&&M.pinchRunUsed?1:0,M?M.relieved||0:0,((M&&M._usedPitchers)||[]).join(','),M&&M.finished?1:0,prFrom,M?M.bases.map(b=>b==null?'':b).join(','):'',S?S.players.length:0].join('|');
  if(_sbMemo.key===key)return _sbMemo.v;
  let ph='代打';
  if(M.pinchUsed)ph='代打（使用済）';
  else if(M.half==='bottom'&&!M.finished&&M.lineup&&M.lineup.length){const curB=curMyBatter();const benchB=S.players.filter(pl=>pl.kind==='B'&&!pl.retired&&!(pl.inj>0)&&!M.lineup.includes(pl)).sort((a,b)=>(b.meet+b.pow)-(a.meet+a.pow))[0];ph=(benchB&&benchB.meet+benchB.pow>curB.meet+curB.pow+4)?'代打：'+benchB.name:'代打';}
  let pr='代走';
  if(M.pinchRunUsed)pr='代走（使用済）';
  else if(M.half==='bottom'&&!M.finished&&prFrom>=0&&M.lineup){const prRid=M.bases[prFrom];const curR=S.players.find(p=>p.id===prRid);const bb2=S.players.filter(pl=>pl.kind==='B'&&!(pl.inj>0)&&!M.lineup.includes(pl)).sort((a,b)=>b.run-a.run)[0];pr=(bb2&&(!curR||bb2.run>curR.run+4))?'代走：'+bb2.name:'代走';}
  const rLeft=2-(M.relieved||0);let rl;
  if(rLeft>0&&M.half==='top'&&!M.finished){const used=new Set((M.starter?[M.starter.id]:[]).concat(M._usedPitchers||[]));const cand=starterPool().filter(p=>!(p.inj>0)&&!used.has(p.id)).sort((a,b)=>pitOverall(b)-pitOverall(a))[0];rl='🔄 継投（あと'+rLeft+'回）'+(cand?'：'+cand.name:'');}
  else rl=rLeft>0?'🔄 継投（あと'+rLeft+'回）':'🔄 継投（使用済）';
  const v={ph,pr,rl};_sbMemo={key,v};return v;}
function curMyBatter(){return M.lineup[M.li%M.lineup.length];}
function curCpuBatter(){return M.opp.batters[M.ci%M.opp.batters.length];}
function recPA(id,fn){if(!M.pa[id])M.pa[id]={ab:0,h:0,hr:0,rbi:0,sb:0};fn(M.pa[id]);}
function recCpuPA(id,fn){if(!M.cpuPa)M.cpuPa={};if(!M.cpuPa[id])M.cpuPa[id]={ab:0,h:0,hr:0};fn(M.cpuPa[id]);} // 相手打者の当日成績（N27）

/* --- 走者進塁と結果適用 --- */
/* --- IMP45: 試合内チャレンジと熱狂フィーバー ---
   毎試合1つの短期目標を出し、良いプレーで熱狂ゲージが貯まる。
   ゲージ満タン時の抽選報酬はその場では確定させず、試合完了時の
   通常報酬へ合算する（途中棄権・未完試合で報酬だけ残らない）。 */
const MATCH_CHALLENGES=[
 {key:'xbh',label:'長打を{target}本打つ',targets:{3:1,6:1,9:2},reward:50},
 {key:'k',label:'三振を{target}つ奪う',targets:{3:2,6:3,9:4},reward:50},
 {key:'hits',label:'安打を{target}本打つ',targets:{3:3,6:5,9:7},reward:60},
 {key:'runs',label:'{target}点取る',targets:{3:2,6:3,9:4},reward:60},
];
function pickMatchChallenge(inn){const d=MATCH_CHALLENGES[Math.floor(Math.random()*MATCH_CHALLENGES.length)];const target=d.targets[inn]||d.targets[6]||1;return {key:d.key,label:d.label.replace('{target}',target),target:target,reward:d.reward};}
function challengeProgress(){if(!M||!M.challenge)return 0;if(M.challenge.key==='xbh')return M.teamXbh||0;if(M.challenge.key==='k')return M.teamK||0;if(M.challenge.key==='hits')return M.teamHits||0;if(M.challenge.key==='runs')return M.score?M.score.me:0;return 0;}
function feverAdd(n){
  if(!M||M.finished||!(n>0))return;
  M.fever=Math.max(0,(M.fever||0)+n);
  while(M.fever>=100){
    M.fever-=100;M.feverDraws=(M.feverDraws||0)+1;
    const table=[10,10,15,15,20,20,30,30,50,100];const prize=table[Math.floor(Math.random()*table.length)];M.feverCoins=(M.feverCoins||0)+prize;
    popupN('🎰 熱狂抽選 +'+prize,'#ffd94d');banner('🔥 フィーバー！ 熱狂抽選 +'+prize+'コイン（試合後加算）',1800);sfx('coin');exciteCrowd(1);
  }
  updateSB();
}
function applyOutcome(side,outcome){
  const isMe=side==='me';const batter=isMe?curMyBatter():curCpuBatter();
  const b=M.bases;let runs=0;const old=[!!b[0],!!b[1],!!b[2]];
  let scoredIds=null; // このプレーで実際に生還した走者のID列（自責のID配分 chargeCpuEr 用。特定できる経路だけ埋める）
  const mark=isMe?(batter.id||'cpu'):(batter.id!=null?batter.id:null); // 相手の走者も打者本人のIDを塁上に残す（従来は null→true の別人格になり、相手の盗塁判定や走者本人の走力を使う進塁判定が一生働かなかった）
  // 注：K/OUT は現在の呼び出し側からは渡されない（手動は outPlayExtras、シミュは simOutcomePA が処理し、併殺率はそちらの 0.40 が実効値）。この分岐は防御的に残す
  if(outcome==='K'||outcome==='OUT'){
    const outsBefore=M.outs;
    M.outs++;
    if(outcome==='K'&&isMe){/* 打者三振 */}
    if(outcome==='K'&&!isMe){M.pit.k++;M.teamK++;}
    // 併殺：1アウトからでも成立する（打者アウト＋一塁走者アウトで回が終わるケースも含む）
    if(outcome==='OUT'&&old[0]&&outsBefore<=1&&Math.random()<0.45){const dpRid=M.bases[0];M.outs++;M.bases[0]=null;inheritedRunnerOut(dpRid);sayAdd(outsBefore===1?'併殺打！ ダブルプレーでチェンジ！':'併殺打！ ダブルプレー！');} // 併殺で消えた一塁走者が継投の残し走者なら自責枠からも外す
  }else if(outcome==='BB'){
    // 四球：フォースになる走者だけ進塁（走者IDを保持。旧実装は打者のIDで上書きしていた）
    const r1=b[0],r2=b[1],r3=b[2],nb=[mark||true,null,null];
    if(r1&&r2&&r3){runs++;scoredIds=[r3];nb[1]=r1;nb[2]=r2;} // 押し出しで生還するのは三塁走者
    else if(r1&&r2){nb[1]=r1;nb[2]=r2;}
    else if(r1){nb[1]=r1;nb[2]=r3;}
    else{nb[1]=r2;nb[2]=r3;}
    M.bases=nb;
  }else if(outcome==='SAC'){
    // 送りバント：打者はアウト、全走者が1つ進塁（三塁走者は生還）
    M.outs++;if(old[2]){runs++;scoredIds=[b[2]];}M.bases=[null,b[0]||null,b[1]||null]; // 犠打で生還するのは三塁走者
  }else{
    const hits={'1B':1,'2B':2,'3B':3,'HR':4}[outcome];
    if(isMe)recPA(batter.id,r=>{r.ab++;r.h++;if(outcome==='HR')r.hr++;});
    else recCpuPA(batter.id,r=>{r.ab++;r.h++;if(outcome==='HR')r.hr++;});
    if(outcome==='1B'){runs=(old[2]?1:0);scoredIds=old[2]?[b[2]]:[];const secondScores=old[1]&&Math.random()<clamp(0.45+(runnerRun(1,isMe)-50)*0.008,0.15,0.92);if(secondScores){runs++;scoredIds.push(b[1]);}M.bases=[mark||true,old[0]?b[0]:null,(old[1]&&!secondScores)?b[1]:null];if(old[1]&&!secondScores)sayAdd('二塁走者は三塁でストップ。');} // 生還判定は走者本人の走力で（E4：従来は単打72%固定・二塁打は打者の走力だった）
    else if(outcome==='2B'){runs=(old[1]?1:0)+(old[2]?1:0);scoredIds=[];if(old[1])scoredIds.push(b[1]);if(old[2])scoredIds.push(b[2]);const firstScores=old[0]&&Math.random()<clamp(0.3+(runnerRun(0,isMe)-50)*0.009,0.08,0.9);if(firstScores){runs++;scoredIds.push(b[0]);}M.bases=[null,mark||true,old[0]&&!firstScores?b[0]:null];}
    else if(outcome==='3B'){runs=old.filter(Boolean).length;scoredIds=[b[0],b[1],b[2]].filter((v,i)=>old[i]);M.bases=[null,null,mark||true];} // 塁上の全走者が生還（打者本人は現投手の走者なので含めない）
    else if(outcome==='HR'){runs=old.filter(Boolean).length+1;scoredIds=[b[0],b[1],b[2]].filter((v,i)=>old[i]);M.bases=[null,null,null];}
    if(isMe){M.teamHits++;if(outcome==='HR'){M.teamHr++;}
      const gs=M.gameStats[batter.id]=M.gameStats[batter.id]||{h:0,hr:0,rbi:0,k:0};gs.h++;if(outcome==='HR')gs.hr++;}
    else M.cpuHits=(M.cpuHits||0)+1;
    if(outcome==='HR'){if(!M.highlights)M.highlights=[];M.highlights.push(M.inning+'回'+(M.half==='top'?'表':'裏')+' '+(isMe?'⭐ ':'')+batter.name+' のホームラン（'+runs+'点）');} // IMP38-16: 結果モーダルのハイライト用に本塁打イベントを貯める
  }
  if(outcome!=='K'&&outcome!=='OUT'&&isMe)recPA(batter.id,r=>{r.rbi+=runs;}); // 押し出し四球・犠打の打点も公式どおり加算
  if(isMe&&runs>0){const gs2=M.gameStats[batter.id]=M.gameStats[batter.id]||{h:0,hr:0,rbi:0,k:0};gs2.rbi+=runs;}
  if(isMe){const wasAhead=M.score.me>M.score.cpu;M.score.me+=runs;if(runs>0&&!wasAhead&&M.score.me>M.score.cpu&&M.starter)M._leadPid=M.starter.id;} // リードを「奪った」瞬間の投手だけを勝ち投手候補にする（E24改：リード中の追加点で上書きすると、先発が作ったリードを継投投手の勝ち星にしてしまう）
  else{const wasCpuAhead=M.score.cpu>M.score.me;M.score.cpu+=runs;if(runs>0&&!wasCpuAhead&&M.score.cpu>M.score.me&&M.starter)M._cpuLeadPid=M.starter.id; // 決勝点を奪われた投手（敗戦投手）も同じく「奪われた瞬間」で記録する
    chargeCpuEr(runs,scoredIds);M.teamEr=(M.teamEr||0)+runs;}
  if(runs>0&&M.lines){const arr=isMe?M.lines.me:M.lines.cpu;arr[M.inning-1]=(arr[M.inning-1]||0)+runs;}
  if(runs>0)sayAdd('🎉 '+runs+'点入った！ スコア '+M.score.cpu+' - '+M.score.me);
  if(isMe){ /* IMP45: 自軍の良いプレーだけで熱狂ゲージを貯める */
    if(outcome==='BB')feverAdd(4+runs*8);
    else if(outcome==='1B')feverAdd(12+runs*8);
    else if(outcome==='2B')feverAdd(18+runs*8);
    else if(outcome==='3B')feverAdd(24+runs*8);
    else if(outcome==='HR')feverAdd(34+runs*8);
    if(outcome==='2B'||outcome==='3B'||outcome==='HR')M.teamXbh=(M.teamXbh||0)+1;
  }else if(outcome==='K')feverAdd(14);
  updateRunners3D();updateSB();
  return runs;
}
function sayAdd(t){say($('commentary').innerHTML+'<br>'+t);} // say側で自動スクロールするので追記時も最新行が見える
function inheritedRunnerOut(id){ // 継投で残した走者がアウトで塁上から消えたら、降板投手の自責枠からも外す（従来は得点時と回終了時しか減らず、盗塁死・併殺で消えた走者の枠が残って、無関係な後続打者の本塁打まで降板投手の自責になっていた）
  if(!M||!M._inheritedIds||id==null)return;const i=M._inheritedIds.indexOf(id);if(i>=0){M._inheritedIds.splice(i,1);M._inheritedLeft=Math.max(0,(M._inheritedLeft||0)-1);}
}
function chargeCpuEr(runs,scorerIds){ // 相手の得点の自責配分：実際に生還した走者が継投で残した走者（_inheritedIds）だった分だけ降板投手へ付け、残りを現投手へ（E3）。scorerIds（生還した走者のID列）が渡されない経路では従来の人数ベース配分にフォールバックする。通常の得点経路だけでなく犠飛・暴投経路でも同じ配分にする
  let erR=runs;
  if(M._inheritedLeft>0){let take;
    if(Array.isArray(scorerIds))take=Math.min(erR,M._inheritedLeft,scorerIds.filter(id=>id!=null&&Array.isArray(M._inheritedIds)&&M._inheritedIds.includes(id)).length); // 人数でなく「生還したのが継承走者か」で配分する（継承走者が残塁のまま現投手の走者が生還した点は現投手へ付く）
    else take=Math.min(erR,M._inheritedLeft);
    if(take>0){(M._inheritedEr=M._inheritedEr||{});M._inheritedEr[M._inheritedPid]=(M._inheritedEr[M._inheritedPid]||0)+take;} // 継承分の自責も ss へ即時書きせず試合内カウンタに貯め、他の投手記録と同じく試合終了時に一括反映する（従来はここだけ即時書きで、途中セーブに未完試合の自責だけが残っていた）
    M._inheritedLeft-=take;erR-=take;
    if(M._inheritedIds){M._inheritedIds=M._inheritedIds.filter(id=>M.bases.includes(id));M._inheritedLeft=Math.min(M._inheritedLeft,M._inheritedIds.length);}} // 生還した継承走者は追跡から外す（同じ選手が同じ回に再び出塁しても降板投手の残し走者扱いにしない）
  M.pit.er+=erR;
}
function runnerRun(idx,isMe){const id=M.bases[idx];if(id==null||id===true)return 55;const p=isMe?S.players.find(x=>x.id===id):(M.opp?M.opp.batters.find(x=>x.id===id):null);return p?p.run:55;} // 塁上走者本人の走力（E4）
function outPlayExtras(isMe,deep,outsBefore){ // 凡退時の併殺と犠牲フライ（E2/E17：従来は併殺がデッドコードで一生起きず、犠飛も存在しなかった）
  if(outsBefore>1)return;
  if(deep&&M.bases[2]){ // 犠牲フライ：深い外野フライで三塁走者がタッチアップ
    const sacRid=M.bases[2]; // 生還するのは三塁走者（自責のID配分用に消す前に控える）
    M.bases[2]=null;
    if(isMe)recPA(curMyBatter().id,r=>{r.ab=Math.max(0,(r.ab||0)-1);});else recCpuPA(curCpuBatter().id,r=>{r.ab=Math.max(0,(r.ab||0)-1);}); // 犠牲フライは公式に打数へ数えない（呼び出し側で凡退として ab+1 済みなので打ち消す）
    if(isMe){const wasAhead=M.score.me>M.score.cpu;M.score.me++;if(!wasAhead&&M.score.me>M.score.cpu&&M.starter)M._leadPid=M.starter.id;const bt=curMyBatter();recPA(bt.id,r=>{r.rbi++;});const gs=M.gameStats[bt.id]=M.gameStats[bt.id]||{h:0,hr:0,rbi:0,k:0};gs.rbi++;} // 犠飛の勝ち越しも勝ち投手記録の対象（従来はこの経路だけ _leadPid が付かなかった）
    else{const wasCpuAhead=M.score.cpu>M.score.me;M.score.cpu++;if(!wasCpuAhead&&M.score.cpu>M.score.me&&M.starter)M._cpuLeadPid=M.starter.id;chargeCpuEr(1,sacRid!=null?[sacRid]:null);M.teamEr=(M.teamEr||0)+1;} // 犠飛の1点も通常の得点と同じ自責配分にする（生還した三塁走者のIDで判定。従来は三塁走者が継投で残した走者でも現投手の自責になっていた）
    if(M.lines){const arr=isMe?M.lines.me:M.lines.cpu;arr[M.inning-1]=(arr[M.inning-1]||0)+1;}
    sayAdd('犠牲フライ！ 三塁走者が生還！ スコア '+M.score.cpu+' - '+M.score.me);if(isMe)feverAdd(10); /* IMP45 */ updateSB();updateRunners3D();return;
  }
  if(M.bases[0]&&Math.random()<0.4){const dpRid=M.bases[0];M.outs++;M.bases[0]=null;inheritedRunnerOut(dpRid);sayAdd('併殺打！ ダブルプレー！');updateSB();updateRunners3D();} // 併殺で消えた走者が継投の残し走者なら自責枠からも外す
}
function paEnd(){
  M.balls=0;M.strikes=0;
  if(M.half==='top')M.ci++;else M.li++;
  if(checkGameEnd())return;
  if(M.outs>=3){endHalf();return;}
  M.busy=false;updateSB();later(nextPA,650);
}
function checkGameEnd(){
  if(!M||M.finished)return false;
  const last=M.maxInn;
  // 表終了時点で裏チーム（自分）リードなら最終回裏なし
  if(M.half==='top'&&M.outs>=3&&M.inning>=last&&M.score.me>M.score.cpu){finishMatch();return true;}
  // 最終回裏でリードしたらサヨナラ
  if(M.half==='bottom'&&M.inning>=last&&M.score.me>M.score.cpu){banner('サヨナラ！！');finishMatch();return true;}
  if(M.half==='bottom'&&M.outs>=3&&M.inning>=last&&M.score.me!==M.score.cpu){finishMatch();return true;}
  if(M.inning>last+Math.max(1,Math.ceil(last/3))){
    if((M.phase==='cs'||M.phase==='js')&&M.score.me===M.score.cpu)return false; // 一発勝負は同点のまま終わらせない：タイブレークで決着まで続ける（A5）
    finishMatch();return true;} // 延長上限(12回相当)
  return false;
}
function endHalf(){
  if(M.half==='top'){M.pit.outs+=3-(M._pitCounted||0);M._pitCounted=0;M._inheritedLeft=0;M._inheritedIds=[];} // 継投で精算済みのアウトは二重に数えない（E3）。継承走者の追跡も回が替わればリセット
  M.outs=0;M.bases=[null,null,null];updateRunners3D();
  if(M.half==='top'){M.half='bottom';say('実況：チェンジ！ '+M.inning+'回裏、ドリームスターズの攻撃！');}
  else{M.half='top';M.inning++;say('実況：チェンジ！ '+M.inning+'回表、守りの時間だ。');}
  buildStadium();updateSB();
  if(checkGameEnd())return;
  const inningAdShown=(M.half==='top'&&(M.inning===3||M.inning===5))?Ads.showInningBreak():false; /* IMP45: 3回と5回の開始前だけ */
  M.busy=false;later(nextPA,inningAdShown?1750:900);
}
function refreshBatterMesh(){
  if(!scene||!M)return;
  if(P3.batter){scene.remove(P3.batter);disposePlayerMesh(P3.batter);allPlayers3D=allPlayers3D.filter(g=>g!==P3.batter);} // 配列からも除去（残り続けると毎打席リークする）。GPU リソースも解放する
  const cpuCol=(M.oppDef)?M.oppDef.color:0xd63b3b;
  const batCol=(M.half==='top')?cpuCol:0x1858e0;
  const person=(M.half==='top')?curCpuBatter():curMyBatter();
  P3.batter=makePlayer(batCol,batCol,true,person);
  P3.batter.position.set(BASE_POS.batter[0],BASE_POS.batter[1],BASE_POS.batter[2]);
  P3.batter.rotation.y=Math.PI+(nameHash(person.name||'x')%3-1)*0.16; // 打者ごとに構えが違う
  scene.add(P3.batter);
}
function refreshPitcherMesh(){ // 投手メッシュだけを差し替える軽い関数（refreshBatterMesh の投手版）。回途中の相手継投でも、次のイニングを待たずに新しい投手の顔・名前でマウンドに立たせる
  if(!scene||!M)return;
  const old=P3.pitcher;
  if(old){scene.remove(old);disposePlayerMesh(old);allPlayers3D=allPlayers3D.filter(g=>g!==old);}
  const cpuCol=(M.oppDef)?M.oppDef.color:0xd63b3b;
  const defCol=(M.half==='top')?0x1858e0:cpuCol;
  const person=(M.half==='top')?M.starter:M.opp.pitcher;
  const pm=makePlayer(defCol,defCol,false,person);pm.userData.isFielder=true;
  pm.position.set(BASE_POS.pitcher[0],0.22,BASE_POS.pitcher[2]);pm.userData.home=new THREE.Vector3(BASE_POS.pitcher[0],0.22,BASE_POS.pitcher[2]);pm.lookAt(0,0,16);scene.add(pm);
  const fi=old?P3.fielders.indexOf(old):-1;if(fi>=0)P3.fielders[fi]=pm;else P3.fielders.push(pm); // 野手配列側も差し替える（resetFielders・chaseBall が古い投手を掴まないように）
  P3.pitcher=pm;
}
function refreshDeckMesh(){ // オンデックの次打者が buildStadium 時点の選手のまま固定されないよう、打席ごとに「実際の次の打者」と違う時だけ作り直す
  if(!scene||!M)return;
  const cpuCol=(M.oppDef)?M.oppDef.color:0xd63b3b;
  const batCol=(M.half==='top')?cpuCol:0x1858e0;
  const person=(M.half==='top')?M.opp.batters[(M.ci+1)%M.opp.batters.length]:M.lineup[(M.li+1)%M.lineup.length];
  if(!person)return;
  const curName=(P3.deck&&P3.deck.userData.person)?P3.deck.userData.person.name:null;
  if(P3.deck&&curName===person.name)return; // 同じ選手なら作り直さない（毎打席の再生成は重い）
  if(P3.deck){scene.remove(P3.deck);disposePlayerMesh(P3.deck);allPlayers3D=allPlayers3D.filter(g=>g!==P3.deck);}
  const deck=makePlayer(batCol,batCol,true,person);
  deck.position.set(BASE_POS.onDeck[0],0,BASE_POS.onDeck[2]);deck.rotation.y=Math.PI*0.8;scene.add(deck);P3.deck=deck;
}
function stealProb(runner,spd){let p=0.45+((spd==null?55:spd)-50)*0.006;if(runner&&runner.skill==='韋駄天')p+=0.08;return clamp(p,0.30,0.88);} // 盗塁成功率（特技「韋駄天」は+8%）
function stealInfoHtml(){ // 盗塁可能な場面だけ、リードランナーの成功率目安を打者カードに出す
  if(!M||M.half!=='bottom'||M.finished)return '';
  let rid=null;if(M.bases[1]&&!M.bases[2])rid=M.bases[1];else if(M.bases[0]&&!M.bases[1])rid=M.bases[0];
  if(rid==null)return '';
  if(typeof rid!=='number')return '<br>💨 タイブレークの自動走者は盗塁できない'; // 自動走者は onSteal でも拒否され盗塁ボタンも無効なのに、成功率の目安だけ出ていた表示の食い違いを直す
  const runner=S.players.find(p=>p.id===rid);
  const spd=runner?runner.run:55;
  const pc=Math.round(stealProb(runner,spd)*100);
  return '<br>💨 盗塁成功率の目安：約'+pc+'%'+(runner?'（'+esc(runner.name)+' 走力'+spd+(runner.skill==='韋駄天'?'・韋駄天+8%':'')+'）':'');
}
function ondeckHtml(side){ // 次打者（オンデック）の予告：打者カードに次の打順を出して継投・配球の判断材料にする
  if(!M)return '';
  if(side==='me'){if(!M.lineup||M.lineup.length<2)return '';const nx=M.lineup[(M.li+1)%M.lineup.length];return '<br>⏭ 次：'+esc(nx.name)+'（ミート'+nx.meet+' パワー'+nx.pow+'）';}
  if(!M.opp||!M.opp.batters||M.opp.batters.length<2)return '';const nc=M.opp.batters[(M.ci+1)%M.opp.batters.length];return '<br>⏭ 次の打者：'+esc(nc.name)+'（ミート'+nc.meet+' パワー'+nc.pow+'）';
}
function zoneHtml(t){
  if(!t)return'';
  const left=clamp(50+t.tx*38,4,96), top=clamp((1-(t.ty-0.35)/1.85)*100,4,96);
  return '<div class="zone"><i style="left:'+left+'%;top:'+top+'%"></i></div>';
}
function oppPitchInfoHtml(){ // 攻撃側の打者カードにも相手投手の球数と疲労を出す（守備側カードには自軍投手の疲労ゲージがあるのに、攻撃側は投球が始まるまで相手の疲れ具合が見えなかった）
  if(!M||!M.opp||!M.opp.pitcher)return '';
  const op=M.opp.pitcher,pc=M.oppPitches||0,fa=Math.max(1,fatigueAt(op));
  return '<br>相手投手：'+esc(op.name)+'（球数'+pc+'）<br>疲労 <span class="statbar"><i style="width:'+clamp(Math.round(pc/fa*100),0,100)+'%"></i></span> '+(pc>fa?'限界超え！継投も近い':'あと約'+Math.max(0,fa-pc)+'球で疲労');
}
function tutoBatCheck(){if(S&&!S.tutoDone&&!S.tutoBat&&M&&M.half==='bottom'){S.tutoBat=true;if(S.tutoDef)S.tutoDone=true;save();toast('📖 打撃：ボールが届く瞬間にスイング！ カーソルで狙うと芯に当たる',4200);}} // IMP40-14: 打撃案内は最初の自軍打席で出す
function nextPA(){tutoBatCheck();
  if(!M||M.finished)return;
  M.balls=0;M.strikes=0;M.busy=false;M._hrReplay=false;M._ibbLock=false;M._stealLock=false;M._boardTk=(M._boardTk||0)+1;updateSB();resetFielders();refreshBatterMesh();refreshDeckMesh(); // 盗塁ロックも打席単位で解く。オンデックも実際の次打者に合わせておく（従来は startPitch まで残り、回が替わった直後の投球前の隙間に正当な盗塁が「1球に1回まで」で弾かれることがあった）
  if(M.inning===7&&M.half==='bottom'&&M.maxInn>=7&&!M._balloon){M._balloon=true;const mRefB=M;setTimeout(()=>{if(M===mRefB&&!M.finished&&M.half==='bottom'&&M.inning===7){releaseBalloons();banner('🎈 ラッキー7！ 黄色いジェット風船！');}},600);} // 予約時点で試合を捕捉し、発火時に同じ場面のままか確認する（導入直後にシミュ/棄権で終わると、結果画面や敗戦後に風船とバナーが遅れて出ていた）
  if(M.inning===5&&M.half==='bottom'&&!M._wave){M._wave=true;const mRefW=M;setTimeout(()=>{if(M===mRefW&&!M.finished&&M.half==='bottom'&&M.inning===5)crowdWave();},400);}
  if(M.inning===M.maxInn&&M.half==='bottom'&&!M._charge){M._charge=true;sfx('charge');}
  const tbKey=M.inning+'-'+M.half; // タイブレークは表・裏それぞれに二塁走者を置く（旧実装は裏に出なかった）
  if(M.inning>M.maxInn&&M._tbKey!==tbKey){M._tbKey=tbKey;if(M.bases.every(b=>!b)){M.bases=[null,true,null];updateRunners3D();updateSB();say('実況：延長タイブレーク！ 無死二塁から開始だ！');banner('⚡ タイブレーク');}}
  if(M.half==='bottom'){
    const bt=curMyBatter();
    showTelop('<img alt="'+esc(bt.name)+'の似顔絵" src="'+drawPortrait(bt.team?bt:Object.assign({},bt,{team:'スターズ'}))+'"><div><div class="tt-name">'+((M.li%M.lineup.length)+1)+'番 '+esc(bt.name)+'</div><div class="tt-sub">'+esc(bt.pos)+'｜ミート'+bt.meet+' パワー'+bt.pow+' 走'+bt.run+(bt.real?'｜'+esc(bt.team):'')+'</div></div>',1650); // 自軍打者のテロップ名も esc する（相手打者側は esc 済みだった非対称の解消）
    const myToday=M.pa[bt.id];
    $('batter-card').innerHTML='<img class="portrait-s" alt="'+esc(bt.name)+'の似顔絵" src="'+drawPortrait(bt.team?bt:Object.assign({},bt,{team:'スターズ'}))+'">打者：<b>'+esc(bt.name)+'</b>（'+esc(bt.pos)+'） '+rankBadge(bt)+((bt.form>=2)?' 🔥絶好調':(bt.form<=-2)?' ❄絶不調':'')+'<br>ミート'+bt.meet+' パワー'+bt.pow+' Lv'+bt.lv+' <span style="white-space:nowrap">｜守備：'+esc(M.fieldAssign&&M.fieldAssign[bt.id]?M.fieldAssign[bt.id]:bt.pos)+'</span>'+(myToday&&myToday.ab?'｜今日：'+myToday.ab+'打数'+myToday.h+'安打':'')+'<br>今季：打率 '+avgText(bt)+' 本'+bt.ss.hr+' 打点'+bt.ss.rbi+(bt.skill?'<br><span class="rare">特技：'+esc(bt.skill)+'</span>':'')+stealInfoHtml()+ondeckHtml('me')+oppPitchInfoHtml();
    $('batter-card').classList.remove('hidden');$('pitch-controls').classList.add('hidden');$('bat-controls').classList.remove('hidden');
    $('btn-swing').disabled=true;$('btn-take').disabled=true;$('btn-bunt').disabled=true;
    const gsT=M.gameStats[bt.id]; // 実況は当日の成績と場面で分岐する（E26：0安打の打者に「当たっている」と言わない）
    const intro=(M.bases[1]||M.bases[2])?'得点圏に走者！ ここで一本出れば大きい。':(gsT&&gsT.h>=2)?'今日は '+gsT.h+' 安打と当たっている！':(gsT&&gsT.hr>0)?'今日すでに本塁打を放っている！':((M.pa[bt.id]&&M.pa[bt.id].ab>=3&&!(gsT&&gsT.h))?'ここまで無安打。そろそろ一本が欲しい。':pick(['さあ打ってくれ！','期待の大砲だ。','チャンスメイク頼む！','ドームの歓声が大きい！','PayPayドームが揺れている！']));
    say('実況：打席には'+esc(bt.name)+'。'+intro);
    if(P3.batter){const bp=BASE_POS.batter;P3.batter.position.set(BASE_POS.onDeck[0],0,BASE_POS.onDeck[2]);
      addTween(0.8,pr=>{P3.batter.position.x=BASE_POS.onDeck[0]+(bp[0]-BASE_POS.onDeck[0])*pr;P3.batter.position.z=BASE_POS.onDeck[2]+(bp[2]-BASE_POS.onDeck[2])*pr;});} // ネクストから歩いて打席へ
    setCam('bat');const tkPA=M.pitchToken||0;later(()=>{if(M&&!M.finished&&(M.pitchToken||0)===tkPA)startPitch();},1000); // 投球予約は予約時点のトークンを捕捉して渡す（従来は startPitch 実行時に読むため、導入1秒内のシミュで pitchToken が進んでも予約が生き残り、シミュ側の次打席と二重に投球が始まるレースがあった）
  }else{
    const cb=curCpuBatter();
    showTelop('<img alt="'+esc(cb.name)+'の似顔絵" src="'+drawPortrait(cb)+'"><div><div class="tt-name">'+esc(cb.name)+'</div><div class="tt-sub">'+(cb.real?esc(cb.team)+'｜':'')+'ミート'+cb.meet+' パワー'+cb.pow+'</div></div>',1200);
    const cbToday=(M.cpuPa&&M.cpuPa[cb.id])?M.cpuPa[cb.id]:null;
    const pg=M.pitGame||{k:0,er:0};
    const fatAt=Math.max(20,fatigueAt(M.starter)-(M.restFatigue||0)); // 疲労開始球数（休養不足の先発は早まる＝E16と表示を一致させる）
    $('batter-card').innerHTML='<img class="portrait-s" alt="'+esc(cb.name)+'の似顔絵" src="'+drawPortrait(cb)+'">相手打者：<b>'+esc(cb.name)+'</b> '+rankBadge(cb)+(cb.real?'（'+esc(cb.team)+'）':'')+'<br>ミート'+cb.meet+' パワー'+cb.pow+'｜相手チーム総合力 '+M.opp.str+(cbToday&&cbToday.ab?'｜今日：'+cbToday.ab+'打数'+cbToday.h+'安打'+(cbToday.hr?'（'+cbToday.hr+'本塁打）':''):'')+(cb.skill?'<br><span class="rare">特技：'+esc(cb.skill)+'</span>':'')+'<br>投手：'+esc(M.starter.name)+'（球速'+Math.round(118+M.starter.vel*0.42)+'km/h / 球数'+(M.myPitches||0)+'）<br>疲労 <span class="statbar"><i style="width:'+clamp(Math.round((M.myPitches||0)/fatAt*100),0,100)+'%"></i></span> '+((M.myPitches||0)>fatAt?'限界超え！':'あと約'+Math.max(0,fatAt-(M.myPitches||0))+'球で疲労')+'<br>自軍投手陣 今日：奪三振'+(pg.k+M.pit.k)+'・自責'+(pg.er+M.pit.er+Object.values(M._inheritedEr||{}).reduce((sv,v)=>sv+v,0))+((M.myPitches||0)>fatAt?'<br>🥵 うちの先発も限界近い…継投どきかも':'')+ondeckHtml('cpu'); // 相手打者の特技も出す（パワーヒッター等が配球判断に要る。自軍打者カードだけに出ていた非対称の解消）。自軍投手の疲労も、相手投手と同じゲージ形式で早めに分かるようにする（従来は球数テキストだけで、超えてから警告が出るだけだった）
    $('bat-controls').classList.add('hidden');$('pitch-controls').classList.remove('hidden');
    say('実況：相手打者'+esc(cb.name)+'を、'+esc(M.starter.name)+'が抑えられるか。');
    aimZone=null; // 打席ごとに狙いはリセット
    setCam('pitch');renderPitchButtons();
  }
}

/* --- 演出ヘルパー（観客・歓声・追球・テロップ） --- */
function umpPunch(){if(!P3.ump)return;if(P3.ump.userData.glb){glbPlay(P3.ump,'Punch_Right',true);return;}if(P3.ump.userData.armR){const a=P3.ump.userData.armR;addTween(0.3,pr=>{a.rotation.x=-2.5*Math.sin(pr*Math.PI);},()=>{a.rotation.x=0;});}}
function crowdWave(){if(!crowdMeshes.length)return;window._crowdHold=performance.now()+2700;const dots=crowdMeshes.slice();
  addTween(2.6,p=>{dots.forEach((d,i)=>{d.position.y=d.userData.y0+Math.max(0,Math.sin(p*6.28-i*0.12))*0.5;});},()=>dots.forEach(d=>{d.position.y=d.userData.y0;}));}
function exciteCrowd(power){
  if(!crowdMeshes.length)return;window._crowdHold=performance.now()+1100;const dots=crowdMeshes.slice();
  addTween(0.95,p=>{const s=Math.sin(p*Math.PI);dots.forEach((d,i)=>{d.position.y=d.userData.y0+s*(0.22+(i%5)*0.1)*power;});},
   ()=>dots.forEach(d=>{d.position.y=d.userData.y0;}));
  swellCrowd(power>=0.8);
}
function dustPuff(x,y,z,n,big){ // 土煙：着地・踏み込み・走塁の足元に
  if(!scene)return;const tex=makeGlowTex(),items=[];n=n||6;
  for(let i=0;i<n;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xcbb28a,transparent:true,opacity:0.5,depthWrite:false}));
    sp.userData.fx=true;sp.position.set(x+rf(-0.3,0.3),y+rf(0,0.15),z+rf(-0.3,0.3));const s=rf(0.3,0.6)*(big?1.6:1);sp.scale.set(s,s,1);scene.add(sp); // IMP39-15: 一時演出は全て fx タグを付ける（シミュの tween 全消しで done が呼ばれず空中残留していた）
    items.push({sp,sx:sp.position.x,sy:sp.position.y,sz:sp.position.z,s0:s,vx:rf(-0.5,0.5),vy:rf(0.4,0.9),vz:rf(-0.5,0.5)});}
  addTween(0.55,p=>{items.forEach(o=>{o.sp.position.x=o.sx+o.vx*0.66*p;o.sp.position.y=o.sy+o.vy*0.66*p;o.sp.position.z=o.sz+o.vz*0.66*p;const s=o.s0+0.46*p;o.sp.scale.set(s,s,1);o.sp.material.opacity=0.5*(1-p);});},
   ()=>items.forEach(o=>{scene.remove(o.sp);disposeObj3D(o.sp);}));
}
let crowdNodes=null;
function startCrowd(){
  if(crowdNodes)return;const c=ac();if(!c)return;
  const len=2*c.sampleRate,buf=c.createBuffer(1,len,c.sampleRate),ch=buf.getChannelData(0);let v=0;
  for(let i=0;i<len;i++){v=v*0.97+(Math.random()*2-1)*0.05;ch[i]=v*2.4;}
  const src=c.createBufferSource();src.buffer=buf;src.loop=true;
  const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=420;
  const g=c.createGain();g.gain.value=0.013*crowdMul();
  src.connect(f).connect(g).connect(c.destination);src.start();crowdNodes={src,gain:g};
}
function swellCrowd(big){
  if(!crowdNodes)return;const c=ac();if(!c)return;const g=crowdNodes.gain.gain,t=c.currentTime;
  g.cancelScheduledValues(t);g.setTargetAtTime((big?0.075:0.045)*crowdMul(),t,0.06);g.setTargetAtTime(0.013*crowdMul(),t+0.5,0.9);
}
function stopCrowd(){if(crowdNodes){try{crowdNodes.src.stop();}catch(e){}crowdNodes=null;}}
function resetFielders(){P3.fielders.forEach(f=>{if(f.userData.home)f.position.copy(f.userData.home);});}
function chaseBall(lx,lz,dur,isOut){
  let best=null,bd=1e9;
  P3.fielders.forEach(f=>{if(f===P3.catcher)return;const dx=f.position.x-lx,dz=f.position.z-lz,d=dx*dx+dz*dz;if(d<bd){bd=d;best=f;}});
  if(!best)return;
  const sx=best.position.x,sz=best.position.z,tx=isOut?lx:lx+rf(-2.5,2.5),tz=isOut?lz:lz+rf(-2,2);
  best.userData.running=true;let puffAcc=0;
  addTween(dur*0.96,p=>{best.position.x=sx+(tx-sx)*p;best.position.z=sz+(tz-sz)*p;puffAcc+=0.016;if(puffAcc>0.17){puffAcc=0;dustPuff(best.position.x,0.12,best.position.z,2);}},()=>{best.userData.running=false;});
}
function showTelop(html,ms){
  const t=$('intro-telop');t.innerHTML=html;t.classList.remove('hidden');
  t.style.animation='none';void t.offsetWidth;t.style.animation='';
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.add('hidden'),ms||1500);
}
function sparkBurst(n,spread){ // 火花：光る粒が重力で落ちながら消える
  if(!scene)return;n=n||14;spread=spread||1;const tex=makeGlowTex(),parts=[],cols=[0xffffff,0xffe97a,0xffb03a];
  for(let i=0;i<n;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:cols[i%3],transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    sp.userData.fx=true;sp.position.set(0.4,1.1,16.2);const s=rf(0.22,0.55);sp.scale.set(s,s,1);scene.add(sp); // IMP39-15
    parts.push({sp,vx:rf(-2.6,2.6)*spread,vy:rf(0.6,3.4)*spread,vz:rf(-2.4,0.6),g:rf(3.5,5.5)});}
  addTween(0.5,p=>{const tt=p*0.5;parts.forEach(o=>{o.sp.position.x=0.4+o.vx*tt;o.sp.position.y=1.1+o.vy*tt-0.5*o.g*tt*tt;o.sp.position.z=16.2+o.vz*tt;o.sp.material.opacity=1-p*p;});},
   ()=>parts.forEach(o=>{scene.remove(o.sp);disposeObj3D(o.sp);}));
}
function impactRing(big){ // 衝撃：閃光＋二重リング（内＝速い白、外＝金）
  if(!scene)return;const tex=makeGlowTex();
  const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:big?0xffd94d:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  fl.userData.fx=true;fl.position.set(0.4,1.12,16.15);fl.scale.set(0.6,0.6,1);scene.add(fl); // IMP39-15
  addTween(0.16,p=>{const s=0.6+p*(big?2.8:1.8);fl.scale.set(s,s,1);fl.material.opacity=0.95*(1-p);},()=>{scene.remove(fl);disposeObj3D(fl);});
  [[0xffffff,0.28,big?2.8:2.0,0.95],[big?0xffd94d:0x9fd8ff,0.5,big?4.6:3.2,0.7]].forEach(cfg=>{
    const m=new THREE.Mesh(new THREE.RingGeometry(0.30,0.40,32),new THREE.MeshBasicMaterial({color:cfg[0],transparent:true,opacity:cfg[3],side:THREE.DoubleSide,depthWrite:false}));
    m.userData.fx=true;m.position.set(0.4,1.12,16.12);scene.add(m); // IMP39-15
    addTween(cfg[1],p=>{const sc=0.4+p*cfg[2];m.scale.set(sc,sc,1);m.material.opacity=cfg[3]*(1-p);},()=>{scene.remove(m);disposeObj3D(m);});});
}
function swingArc(){ // バットの風切り弧
  if(!scene)return;
  const m=new THREE.Mesh(new THREE.RingGeometry(0.55,1.1,20,1,-0.4,2.3),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.5,side:THREE.DoubleSide,depthWrite:false}));
  m.userData.fx=true;m.position.set(0.4,1.15,16.3);m.rotation.x=0.4;scene.add(m); // IMP39-15
  addTween(0.16,p=>{m.rotation.z=-p*1.6;m.material.opacity=0.5*(1-p);const s=1+p*0.5;m.scale.set(s,s,1);},()=>{scene.remove(m);disposeObj3D(m);});
}
function impactFX(strength,perfect){
  freezeT=perfect?0.17:0.05+strength*0.07;               // ヒットストップ（当たった瞬間に時が止まる）
  shakeAmp=Math.max(shakeAmp,0.05+strength*0.15+(perfect?0.09:0)); // 画面シェイク
  fovPunch=Math.min(1,0.3+strength*0.7+(perfect?0.15:0)); // カメラが一瞬グッと寄る
  impactRing(perfect||strength>=0.9);
  sparkBurst(perfect?30:Math.round(8+strength*14),perfect?1.9:1.1+strength*0.5);
}
/* --- PayPayドーム名物：ラッキー7の風船・勝利の花火 --- */
function releaseBalloons(){
  if(!scene)return;const tex=makeGlowTex(),items=[];
  for(let i=0;i<38;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xffd21f,transparent:true,opacity:0.95,depthWrite:false}));
    const a=rf(-1.1,1.1),r=rf(38,47);sp.position.set(Math.sin(a)*r,rf(3,7),-4-Math.cos(a)*r);sp.scale.set(1,1.25,1);
    sp.userData.ph=rf(0,6.3);sp.userData.fx=true;sp.userData.x0=sp.position.x;sp.userData.y0=sp.position.y;scene.add(sp);items.push(sp);}
  addTween(5,p=>{items.forEach(sp=>{sp.position.y=sp.userData.y0+p*16.5+Math.sin(p*9+sp.userData.ph)*0.35;sp.position.x=sp.userData.x0+Math.sin(p*6+sp.userData.ph)*0.6;sp.material.opacity=0.95*(1-Math.max(0,p-0.75)*4);});},
   ()=>items.forEach(sp=>{scene.remove(sp);disposeObj3D(sp);}));
  swellCrowd(true);
}
function particleBurst(cx,cy,cz,color){
  if(!scene)return;const tex=makeGlowTex(),items=[];
  for(let i=0;i<26;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color,transparent:true,depthWrite:false}));
    sp.position.set(cx,cy,cz);const th=rf(0,6.28),ph=rf(0,3.14),v=rf(2.5,6);
    sp.userData.v=[Math.sin(ph)*Math.cos(th)*v,Math.cos(ph)*v*0.8,Math.sin(ph)*Math.sin(th)*v];sp.userData.fx=true;sp.userData.o=[cx,cy,cz];sp.scale.set(0.85,0.85,1);scene.add(sp);items.push(sp);}
  addTween(1.15,p=>{const e=p*1.15;items.forEach(sp=>{const o=sp.userData.o,v=sp.userData.v;sp.position.x=o[0]+v[0]*2.7*e;sp.position.y=o[1]+v[1]*2.7*e-1.35*e*p;sp.position.z=o[2]+v[2]*2.7*e;sp.material.opacity=1-p;});},
   ()=>items.forEach(sp=>{scene.remove(sp);disposeObj3D(sp);}));
}
function launchFireworks(){
  if(reducedMotion())return; // IMP38-14: 動きを減らす設定では勝利花火を打ち上げない
  const cols=[0xffd94d,0xff6b6b,0x6bc5ff,0x8aff8a,0xff9ff3];
  for(let i=0;i<5;i++)setTimeout(()=>{if(M&&!M.finished)return;particleBurst(rf(-22,22),rf(23,32),rf(-26,-2),cols[i%5]);sfx('hr');},i*380); // 連発の途中からでも、進行中の試合が始まっていたら残りを打ち上げない
}
/* --- プロスピA式ミートカーソル --- */
let cursorPos={x:0.5,y:0.5},cursorMoved=false;
function aimBonus(t){
  if(!cursorMoved)return 0;
  const txC=(cursorPos.x-0.5)*2*1.15, tyC=0.3+(1-cursorPos.y)*1.8;
  const d=Math.hypot(txC-t.tx,tyC-t.ty);
  return d<0.35?0.22:d<0.6?0.1:d>1.0?-0.16:0;
}
/* --- 攻撃：投球とスイング --- */
const PITCH_TYPES=[
 {k:'fast',label:'ストレート',spd:[138,158],brk:0,spin:11,late:1.7},
 {k:'slider',label:'スライダー',spd:[122,138],brk:0.9,spin:7,late:2.3},
 {k:'curve',label:'カーブ',spd:[105,122],brk:-1.1,spin:-8,late:1.5},
 {k:'fork',label:'フォーク',spd:[120,134],brk:0,drop:0.72,spin:4,late:1.7},
 {k:'shoot',label:'シュート',spd:[128,142],brk:-0.7,spin:9,late:2.0},
 {k:'cutter',label:'カットボール',spd:[128,142],brk:0.45,spin:10,late:2.6},
 {k:'sinker',label:'シンカー',spd:[126,140],brk:-0.55,drop:0.38,spin:8,late:2.2},
 {k:'split',label:'スプリット',spd:[124,138],brk:0.08,drop:0.88,spin:3,late:1.9},
 {k:'changeup',label:'チェンジアップ',spd:[106,120],brk:-0.35,drop:0.3,spin:6,late:1.6},
 {k:'knuckle',label:'ナックル',spd:[95,112],brk:0.15,spin:0.6,late:1.2,flutter:1},
];
const PITCH_COLORS={fast:0xffffff,slider:0x54e0ff,curve:0xffe97a,fork:0xff7ad9,shoot:0x9dff8a,cutter:0xff8c42,sinker:0x2ee6a8,split:0xb388ff,changeup:0x64b5f6,knuckle:0xe8e4da};
function pitchMotion(P,form,stretch,onRelease){
  // 本格投球モーション：構え→脚上げ→踏み込み→腕を振り抜いてリリース→フォロースルー
  if(!P||!P.userData.armR){if(onRelease)onRelease();return;}
  const armR=P.userData.armR,armL=P.userData.armL,legL=P.userData.legL,shinL=P.userData.shinL;
  const AF=P.userData.glb?-0.55:1; // 外部モデルはボーンのX軸の正負が逆なので、腕の振りを反転・縮小する
  const peak=[-2.5,-2.05,-1.35][form||0]; // オーバースロー/スリークォーター/サイド
  const lift=stretch?0.35:1.0;           // 走者がいればセットポジション（小さく速く）
  const bRX=P.rotation.x,bRY=P.rotation.y,bRZ=P.rotation.z,bY=P.position.y,bZ=P.position.z;
  P.userData.inMotion=true;P.userData.motionGen=(P.userData.motionGen||0)+1;const motionGen=P.userData.motionGen;
  setTimeout(()=>{if(P.userData.inMotion&&P.userData.motionGen===motionGen){armR.rotation.x=0;if(armL)armL.rotation.x=0;if(legL)legL.rotation.x=0;if(shinL)shinL.rotation.x=0;P.rotation.set(bRX,bRY,bRZ);P.position.y=bY;P.position.z=bZ;P.userData.inMotion=false;}},Math.round(1700/speedMul)); // 打者のスイングでtweenが消えた場合の姿勢復旧。世代が進んでいたら次球のモーションなので触らない（速度2〜3倍で前球のタイマーが次球途中に発火していた）。時間も速度に連動させる
  if(form===2)P.rotation.z=bRZ+0.18;
  addTween(0.42*lift+0.12,p=>{const s=Math.sin(p*Math.PI*0.5); // 1) 脚上げと体のひねり
    if(legL)legL.rotation.x=-1.05*lift*s;if(shinL)shinL.rotation.x=1.15*lift*s;
    armR.rotation.x=AF*peak*0.55*s;if(armL)armL.rotation.x=AF*-0.7*s;
    P.rotation.y=bRY+0.38*s;P.position.y=bY-0.05*s;},
  ()=>{addTween(0.20,p=>{ // 2) 踏み込み＋腕をトップへ
     if(legL)legL.rotation.x=-1.05*lift*(1-p)-0.15*p;if(shinL)shinL.rotation.x=1.15*lift*(1-p);
     armR.rotation.x=AF*peak*(0.55+0.45*p);P.rotation.y=bRY+0.38*(1-p*1.6);P.position.z=bZ+0.55*p;P.position.y=bY-0.05+0.05*p;},
   ()=>{dustPuff(P.position.x,0.1,bZ+1.0,4); // 踏み込みの土煙
    addTween(0.09,p=>{armR.rotation.x=AF*(peak+(0.95-peak)*p);P.rotation.x=bRX+0.22*p;}, // 3) 振り抜き
    ()=>{if(onRelease)onRelease();
     addTween(0.38,p=>{armR.rotation.x=AF*(0.95-1.15*p);if(armL)armL.rotation.x=AF*(-0.7+0.55*p);P.rotation.x=bRX+0.22*(1-p*0.6);P.position.z=bZ+0.55*(1-p);}, // 4) フォロースルー
     ()=>{armR.rotation.x=0;if(armL)armL.rotation.x=0;if(legL)legL.rotation.x=0;if(shinL)shinL.rotation.x=0;P.rotation.set(bRX,bRY,bRZ);P.position.y=bY;P.position.z=bZ;P.userData.inMotion=false;});
    });});});
}
function fatigueAt(p){let base=Math.round(60+(((p&&p.sta)||50)*0.5));if(p&&p.skill==='鉄腕')base+=30;return base;} // 疲労し始める球数（体力連動：sta50→85球、sta90→105球／特技「鉄腕」は+30球）
function pitchPoolFor(pp){ // 投手の能力で解禁される球種プール（相手投手用。自軍の myPitches と同じ段階制）
  const unlock={changeup:34,curve:40,cutter:46,slider:52,sinker:58,fork:64,split:70,knuckle:78};
  return PITCH_TYPES.filter(t=>t.k==='fast'||(t.k==='shoot'?pp.vel>=68:pp.brk>=(unlock[t.k]||0)));
}
function startPitch(){
  if(!M||M.finished||M.half!=='bottom')return;
  if(M.busy)return; // 予約済みの開始タイマーが重なっても投球を二重に始めない（ボール演出と判定が二重化する事故防止）
  M.busy=true;M.swungEarly=false;M._stealLock=false; // 新しい1球が始まったら盗塁ロックを解除する（盗塁は1球に1回まで）
  // 相手の継投（E13）：疲労限界を超えたら控え投手へ交代する（従来は相手先発が何球でも投げ続けた）
  if(!M.opp._relieved&&M.opp.reliever&&(M.oppPitches||0)>fatigueAt(M.opp.pitcher)+30){
    M.opp.pitcher=M.opp.reliever;M.opp._relieved=true;M.oppPitches=0;M._prevCpuPitch=null;M.pitchLog=[];
    refreshPitcherMesh(); // 3Dの投手メッシュもその場で差し替える（従来は次のイニング交代まで先発の顔・名前のまま投げ続け、実況と食い違っていた）
    say('実況：相手が継投！ マウンドに '+esc(M.opp.pitcher.name)+' が上がる。');toast('🔄 相手が継投：'+M.opp.pitcher.name);
  }
  // 相手の敬遠（N58）：終盤の接戦、一塁が空いていて強打者が打席なら相手も勝負を避ける
  {const bt0=curMyBatter();
   if(M.inning>=M.maxInn-1&&(M.score.cpu-M.score.me)>=0&&(M.score.cpu-M.score.me)<=1&&!M.bases[0]&&(bt0.meet+bt0.pow)>=165&&Math.random()<0.25){
     M.oppPitches=(M.oppPitches||0)+4;say('実況：相手が敬遠！ '+esc(bt0.name)+' との勝負を避けた。');toast('🚶 相手が敬遠した');
     $('pitch-info').innerHTML='相手の作戦：敬遠（'+esc(bt0.name)+' を歩かせた）'; // 前球表示が前の打席のまま残らないようにする
     applyOutcome('me','BB');paEnd();return;}}
  const pp=M.opp.pitcher;
  const pool=pitchPoolFor(pp); // 相手も能力で球種が解禁される（自軍と同ルール）
  const type=(Math.random()<0.055&&pp.brk>=78)?PITCH_TYPES[9]:pick(pool); // ナックルは解禁した投手だけの魔球
  const speed=Math.round(clamp(rf(type.spd[0],type.spd[1])+(pp.vel-60)*0.25,95,168));
  // カウントで配球が変わる（E10：3ボールではゾーンに集め、追い込んだら外へ外す）
  let zoneP=0.68;if(M.balls>=3)zoneP=0.82;else if(M.strikes>=2)zoneP=0.54;
  if(M._prevCpuPitch&&M._prevCpuPitch.k===type.k)zoneP-=0.04; // 同じ球種の連投は読まれやすい（E12）
  const inZone=Math.random()<zoneP;
  const tx=inZone?rf(-0.5,0.5):rf(0.6,1.1)*(Math.random()<0.5?-1:1);
  const ty=inZone?rf(0.75,1.65):rf(0.3,2.1);
  const dur=clamp(1.55-(speed-100)*0.0055,0.95,1.5);
  M.pitch={type,speed,tx,ty,dur};M.oppPitches=(M.oppPitches||0)+1;M.flutterSeed=rf(0,6.28);
  M._prevCpuPitch={k:type.k,speed}; // 配球の記憶（E12）
  if(P3.zoneFrame)P3.zoneFrame.visible=true;
  if(P3.targetRing){P3.targetRing.position.set(tx,ty,16.3);P3.targetRing.visible=true;}
  if(ballTrailLine)ballTrailLine.material.color.set(PITCH_COLORS[type.k]||0xffffff);
  // プロスピA式ミートカーソル：ボールの到達点に指で合わせる
  cursorPos={x:0.5,y:0.5};cursorMoved=false;
  $('cursor-ring').style.left='50%';$('cursor-ring').style.top='50%';
  $('cursor-zone').classList.remove('hidden');$('cursor-ball').classList.remove('hidden');
  M.pitchLog=M.pitchLog||[];M.pitchLog.push(type.label);if(M.pitchLog.length>6)M.pitchLog.shift(); // 配球履歴（N1）
  $('pitch-info').innerHTML='⚾ '+esc(M.opp.pitcher.name)+'（球数'+M.oppPitches+'）<br>疲労 <span class="statbar"><i style="width:'+clamp(Math.round(M.oppPitches/Math.max(1,fatigueAt(M.opp.pitcher))*100),0,100)+'%"></i></span> '+(M.oppPitches>fatigueAt(M.opp.pitcher)?'限界超え！':'あと約'+Math.max(0,fatigueAt(M.opp.pitcher)-M.oppPitches)+'球で疲労')+'<br>球速表示は打った後！'+(M.pitchLog.length>1?'<br>配球：'+M.pitchLog.slice(0,-1).slice(-4).join(' → '):'')+(M.oppPitches>fatigueAt(M.opp.pitcher)?'<br>🥵 相手投手は疲れている！':'');
  $('pitch-coming').classList.remove('hidden');
  // 本格投球モーション（フォームは投手ごとに3種、走者がいればセットポジション）
  const tk=M.pitchToken||0;
  pitchMotion(P3.pitcher,nameHash(pp.name)%3,M.bases.some(b=>b),()=>{
    if(!M||M.finished||(M.pitchToken||0)!==tk)return;
    if(ballMesh)ballMesh.visible=true;M.ballLive=true;M.ballP=0;
    $('btn-swing').disabled=false;$('btn-take').disabled=false;$('btn-bunt').disabled=false;
    addTween(dur,p=>{
      M.ballP=p;
      const z=0.4+17*p, x=Math.sin(Math.pow(p,type.late||1.7)*Math.PI)*type.brk*0.85 + tx*p + (type.flutter?Math.sin(p*23+M.flutterSeed)*0.09*p:0); // 変化は球種ごとに遅れて鋭く、ナックルは揺れる
      let y=1.35+(ty-1.35)*p; if(type.drop)y-=Math.sin(Math.max(0,p-0.55)*Math.PI)*type.drop;
      if(ballMesh){ballMesh.position.set(x,y,z);ballMesh.rotation.x=p*(type.spin||10);ballMesh.rotation.z=type.brk*2*p;}
      const bd=$('cursor-ball');bd.style.left=clamp(50+x*34,3,97)+'%';bd.style.top=clamp((1-(y-0.3)/1.8)*100,3,97)+'%';
    },()=>{ if(ballMesh)ballMesh.visible=false;M.ballLive=false;$('cursor-zone').classList.add('hidden');if(P3.zoneFrame)P3.zoneFrame.visible=false;if(P3.targetRing)P3.targetRing.visible=false;calledPitch(); },undefined,'pitch');
  });
}
function calledPitch(){
  if(!M||M.finished)return;
  $('pitch-coming').classList.add('hidden');
  $('btn-swing').disabled=true;$('btn-take').disabled=true;$('btn-bunt').disabled=true;
  const t=M.pitch, inZone=Math.abs(t.tx)<=0.55&&t.ty>=0.7&&t.ty<=1.75;
  // フレーミング（際どい球がストライクになる）はゾーンからの距離で減衰させる（E10：従来は一律25%）
  const edge=Math.max(Math.abs(t.tx)-0.55,Math.abs(t.ty-1.22)-0.53);
  const frameP=clamp(0.3-edge*0.5,0.03,0.3);
  if(M.swungEarly){M.strikes++;sfx('whiff');say('実況：早振り空振り！ '+t.type.label+' '+t.speed+'km/h、ストライク！');if(M.strikes>=3)umpPunch();}
  else if(inZone||Math.random()<frameP){M.strikes++;sfx('catch');say('実況：見逃しストライク！ '+t.type.label+' '+t.speed+'km/h が決まった。');if(M.strikes>=3)umpPunch();}
  else if(Math.abs(t.tx)<0.85&&Math.random()<0.09){ // 内角寄りのボール球の一部は死球に（E18）
    say('実況：死球！ 内角の球が打者に当たった！');sfx('hit');vib('0,40');
    $('pitch-info').innerHTML='前球：'+t.type.label+' '+t.speed+'km/h（死球）'+zoneHtml(t);
    applyOutcome('me','BB');paEnd();return;}
  else if(M.bases.some(b=>b)&&Math.abs(t.tx)>=0.75&&Math.random()<0.07){ // 相手投手の暴投（自軍投球側にだけ存在した非対称の解消。ヘルプの「両軍とも暴投になり得る」とも揃える）
    if(M.balls<3)M.balls++;sfx('out');const wpRun=M.bases[2]?1:0; /* IMP43-7: 3ボール時は暴投として走者を進め、カウントだけ3で止める（自軍投手側と完全に対称にする。従来は分岐条件に balls<3 があり、3ボールでは暴投自体が発生せず四球になっていた） */M.bases=[null,M.bases[0],M.bases[1]];
    if(wpRun){const wasA2=M.score.me>M.score.cpu;M.score.me++;if(!wasA2&&M.score.me>M.score.cpu&&M.starter)M._leadPid=M.starter.id;if(M.lines)M.lines.me[M.inning-1]=(M.lines.me[M.inning-1]||0)+1;}
    say('実況：暴投！ 相手投手の球が大きく逸れて走者が進んだ！'+(wpRun?' 1点入った！':''));updateRunners3D();updateSB();
    if(checkGameEnd())return;
    $('pitch-info').innerHTML='前球：'+t.type.label+' '+t.speed+'km/h（暴投）'+zoneHtml(t);M.busy=false;updateSB();later(startPitch,750);return;}
  else{M.balls++;sfx('catch');say('実況：ボール。'+t.type.label+' '+t.speed+'km/h は外れた。');}
  $('pitch-info').innerHTML='前球：'+t.type.label+' '+t.speed+'km/h'+zoneHtml(t);
  if(t.speed>=150)showTelop('<div><div class="tt-name">⚡ '+t.speed+'km/h</div><div class="tt-sub">'+t.type.label+'（レーダーガン計測）</div></div>',800);
  afterPitchCount();
}
function afterPitchCount(){
  if(M.strikes>=3){
    const bt=curMyBatter();recPA(bt.id,r=>{r.ab++;});
    sayAdd('三振…！ '+esc(bt.name)+'、悔しい見逃し/空振り三振。');sfx('out');
    M.outs++;paEnd();return;
  }
  if(M.balls>=4){sayAdd('フォアボール！ 出塁だ。');applyOutcome('me','BB');paEnd();return;}
  M.busy=false;updateSB();later(startPitch,750);
}
function onSwing(){
  if(!M||M.finished||!M.ballLive)return;
  sfx('whiff');
  const z=0.4+17*M.ballP, dz=z-16.4;
  if(dz<-2.3){M.swungEarly=true;$('btn-swing').disabled=true;$('btn-take').disabled=true;$('btn-bunt').disabled=true;say('実況：早すぎるスイング！');return;} // 早振りした球はその球のアクションを使い切った扱いにし、見送り・バントも閉じる（従来はバントだけ生きていて、早振りストライクをバントで回避できた）
  if(dz>0.55){ // 遅れ側にも打ち切りを（E20：従来はボールがミットに収まってからでも振れて当たった）
    M.ballLive=false;killTweens('pitch');if(ballMesh)ballMesh.visible=false;$('cursor-zone').classList.add('hidden');$('pitch-coming').classList.add('hidden');
    if(P3.zoneFrame)P3.zoneFrame.visible=false;if(P3.targetRing)P3.targetRing.visible=false; // 遅振り経路でもゾーン枠と照準リングを消す（従来は次打席の導入まで残っていた。通常の見逃し・コンタクト経路と揃える）
    M.strikes++;sfx('whiff');say('実況：遅すぎるスイング…ボールは既にミットの中だ。');afterPitchCount();return;}
  // バットが当たる処理へ（投球アニメだけを止めてボールを引き継ぐ。観客ウェーブ等の演出は止めない＝E5）
  M.ballLive=false;killTweens('pitch');
  if(P3.batter){const b=P3.batter;if(b.userData.glb){glbPlay(b,'Sword_Slash',true);}else{addTween(0.07,p=>{b.rotation.y=Math.PI+p*0.35;},()=>{addTween(0.09,p=>{b.rotation.y=Math.PI+0.35-p*2.65;},()=>{addTween(0.24,p=>{b.rotation.y=Math.PI-2.3+p*2.3;});});});}}
  swingArc();
  resolveContact(dz);
}
function onTake(){
  if(!M||!M.ballLive)return;
  $('btn-swing').disabled=true;$('btn-take').disabled=true;$('btn-bunt').disabled=true;
  say('実況：見送った…');
}
function onBunt(){
  if(!M||!M.ballLive)return;
  if(M.swungEarly){toast('その球はもう振っている');return;} // 1球に2アクションは不可（ボタンの無効化と二重にガードする）
  const z=0.4+17*M.ballP;if(Math.abs(z-16.4)>2.6){toast('バントのタイミングが合わない！');return;} // タイミングが合わない時はカーソルを消さない（従来は最初に消していたため、その球の残りをカーソルなしで打つ羽目になっていた）
  $('cursor-zone').classList.add('hidden');
  if(P3.zoneFrame)P3.zoneFrame.visible=false;if(P3.targetRing)P3.targetRing.visible=false; // バント経路でもゾーン枠と照準リングを消す（遅振り経路と同じ残り物の解消）
  M.ballLive=false;killTweens('pitch');if(ballMesh)ballMesh.visible=false;
  $('pitch-coming').classList.add('hidden');
  const bt=curMyBatter();const r=Math.random();
  const hasRunner=M.bases.some(b=>b);
  if(r<0.16){if(M.strikes>=2){recPA(bt.id,x=>{x.ab++;});M.outs++;say('実況：バントはファウル…2ストライク後のバントファウルは三振！');sfx('out');paEnd();}else{M.strikes++;say('実況：バントはファウル。');afterPitchCount();}}
  else if(!hasRunner){ // 走者なしは「バントヒット狙い」として分岐する（C7：送りバントの実況で自動アウトになる不整合を解消）。成功率はミートと走力で決まる
    const hitP=clamp(0.26+(bt.meet-50)*0.002+(bt.run-50)*0.002,0.14,0.42);
    if(r<0.16+hitP){say('実況：セーフティバント！ 内野安打になった！');applyOutcome('me','1B');paEnd();}
    else{recPA(bt.id,x=>{x.ab++;});M.outs++;say('実況：バントヒットならず…走者がいない場面のバントはリスクが高い。');sfx('out');paEnd();}}
  else if(r<0.26){say('実況：バントが内野安打に！');applyOutcome('me','1B');paEnd();}
  else if(M.outs>=2){ // 2アウトでは送りバントは成立しない（打者アウト＝チェンジで得点も入らない）ため、バントヒット狙いとして扱う
    if(r<0.55){say('実況：2アウトからのバントヒット！ 意表を突いた！');applyOutcome('me','1B');paEnd();}
    else{recPA(bt.id,x=>{x.ab++;});M.outs++;say('実況：バント失敗…2アウトでは送れない（打者アウト）。');sfx('out');paEnd();}}
  else if(r<0.26+clamp(0.15-(bt.meet-50)*0.002,0.05,0.25)){recPA(bt.id,x=>{x.ab++;});M.outs++;say('実況：バント失敗…打者アウト、走者は進めない。');sfx('out');paEnd();} // 失敗率はバント技術（ミート）で下がる
  else{say('実況：きれいな送りバント！');recPA(bt.id,x=>{});applyOutcome('me','SAC');paEnd();}
}
function resolveContact(dz){
  $('pitch-coming').classList.add('hidden');
  $('cursor-zone').classList.add('hidden');
  if(P3.zoneFrame)P3.zoneFrame.visible=false;if(P3.targetRing)P3.targetRing.visible=false;
  $('btn-swing').disabled=true;$('btn-take').disabled=true;$('btn-bunt').disabled=true;
  const bt=curMyBatter(),t=M.pitch;
  const q=clamp(1-Math.abs(dz)/(dz>0?1.7:2.4),0,1); // 遅れ側の減衰を急にする（E20：前後対称に近づける）
  const perfect=Math.abs(dz)<=0.55;
  const ab=aimBonus(t);
  let contactP=0.30+(bt.meet-55)*0.005+q*0.38-(t.type.brk!==0||t.type.drop?0.05:0)+ab+((M.oppPitches||0)>fatigueAt(M.opp.pitcher)?0.04:0)+((bt.form||0)*0.008); // 相手投手の疲労と打者の調子
  if(bt.skill==='神の目')contactP+=0.06;
  // 特技の実効化（C1）・相手投手能力の反映（C3）・守備ミスマッチ（C2）
  const pp2=M.opp.pitcher;
  const clutch=M.inning>=M.maxInn-1&&Math.abs(M.score.me-M.score.cpu)<=1;
  const sayonara=M.inning>=M.maxInn&&M.half==='bottom'&&M.score.me<=M.score.cpu&&(M.score.cpu-M.score.me)<=1;
  if(bt.skill==='勝負強い'&&clutch)contactP+=0.04;
  if(bt.skill==='サヨナラ男'&&sayonara)contactP+=0.08;
  if(M.lineup.some(pl=>pl.skill==='ムードメーカー'))contactP+=0.015; // ムードメーカーがいる打線は繋がりやすい
  if(pp2.skill==='豪速球')contactP-=0.03;
  if(pp2.skill==='奪三振王')contactP-=0.03; // 相手投手の奪三振王も効かせる（自軍投手側だけ効く非対称の解消）
  if(M.opp.batters.some(pl=>pl.skill==='守備職人'))contactP-=0.02; // 相手野手の守備職人も効かせる（同上）
  if(pp2.skill==='お化けフォーク'&&t.type.k==='fork')contactP-=0.05;
  if(t.type.brk||t.type.drop)contactP-=(pp2.brk-60)*0.0007; // 変化のキレは投手の変化量で決まる
  contactP-=(M.opp.defMismatch||0)*0.008; // 相手守備の本職外はこちらの好機
  contactP=clamp(contactP,0.05,0.9);
  if(ab>=0.2)say('実況：ミートカーソルばっちり！ 芯で捉えた！');
  if(Math.random()>contactP){
    if(q>0.42&&Math.random()<0.45){ // ファウル
      if(Math.random()<0.13){ // ファウルフライを野手が捕ればアウト（E19：ファウル粘りがノーリスクでなくなる）
        recPA(bt.id,r=>{r.ab++;});M.outs++;say('実況：ファウルフライ…野手が際どく捕った！ アウト。');sfx('catch');updateSB();paEnd();return;}
      if(M.strikes<2)M.strikes++;
      say('実況：ファウル！ あと少しだった。'+t.type.label+' '+t.speed+'km/h');sfx('bat');shakeAmp=Math.max(shakeAmp,0.05);impactRing(false);
      M.busy=false;updateSB();later(startPitch,700);return;
    }
    M.strikes++;sfx('whiff');say('実況：空振り！ '+t.type.label+' '+t.speed+'km/h にバットが回る。');
    $('pitch-info').innerHTML='前球：'+t.type.label+' '+t.speed+'km/h'+zoneHtml(t);
    afterPitchCount();return;
  }
  // 当たった！
  sfx('bat');vib('0,25');if(perfect){flash();banner('ジャストミート！');sparkBurst();sfx('metal');}
  const pullBias=((nameHash(bt.name)%21)-10)/22; // 打者ごとに引っ張り傾向がある（E21：名前から決定的に導出、セーブ変更なし）
  const dir=clamp((dz<-0.5?rf(-1.0,-0.55):dz>0.5?rf(0.55,1.0):rf(-0.3,0.3))+pullBias,-1.15,1.15);
  let hitQ=q*30+(bt.meet+bt.pow-110)*0.18+rf(0,26)+(bt.skill==='パワーヒッター'?5:0)+(bt.skill==='安打製造機'?4:0)+(bt.skill==='サヨナラ男'&&sayonara?4:0)+(perfect?6:0)+(ab>=0.2?9:ab>0?4:ab<0?-5:0);
  hitQ-=Math.max(0,S.stadiumLv-5)*0.35; // 球場Lv6以降はフェンスが高く、本塁打が僅かに出にくい（E22：球場の成長が試合内容にも返る）
  let outcome;const hx=Math.random();
  if(hitQ<33)outcome='OUT';
  else if(hitQ<45)outcome=hx<0.38?'1B':'OUT';
  else if(hitQ<55)outcome=hx<0.50?'1B':hx<0.68?'2B':'OUT';
  else if(hitQ<65)outcome=hx<0.30?'1B':hx<0.64?'2B':hx<0.86?'HR':hx<0.92?'3B':'OUT';
  else outcome=hx<0.48?'HR':hx<0.78?'2B':hx<0.86?'3B':'1B';
  const oppDefAvg=M.opp.batters.length?M.opp.batters.reduce((s,pl)=>s+(pl.def||50),0)/M.opp.batters.length:55;if(outcome==='OUT'&&Math.random()<clamp(0.02+(60-oppDefAvg)*0.0004,0.01,0.05))outcome='ERR'; // 失策（E18：相手野手の平均守備が低いほど起きやすい。相手打者側の myDefAvg 連動と揃える。従来は一律3%で相手守備と無関係だった。安打にはならない）
  const dist=outcome==='HR'?rf(37,44):outcome==='OUT'?rf(14,30):outcome==='1B'?rf(10,20):rf(26,36);
  impactFX(outcome==='HR'?1:outcome==='OUT'?0.25:0.55,perfect);
  if(outcome==='2B'||outcome==='3B'||outcome==='HR')slowT=0.42; // 長打は打球がゆっくり伸びる
  if(perfect||outcome==='HR')sfx('crack');
  const lx=Math.sin(dir)*dist, lz=16.4-Math.cos(dir)*dist;
  chaseBall(lx,lz,0.85,outcome==='OUT');
  if(ballTrailLine)ballTrailLine.material.color.set(outcome==='HR'?0xffd94d:0xffffff);
  if(M.half==='bottom'&&M.inning>=M.maxInn&&M.score.me===M.score.cpu)slowmo=0.5; // サヨナラの場面はスローモーション
  setCam('follow');if(ballMesh)ballMesh.visible=true;
  const finishHit=()=>{
     if(!M||M.finished)return; // 飛翔中に棄権して試合が終了済みなら、結果を後から書き込まない
     if(ballMesh)ballMesh.visible=false;setCam('bat');slowmo=1;dustPuff(lx,0.15,lz,outcome==='OUT'?8:5,outcome!=='OUT');
     if(outcome==='HR'){banner('ホームラン！！');sfx('hr');vib('0,70,50,150');exciteCrowd(1);
       particleBurst(lx,4,lz,0xffd94d);setTimeout(()=>{if(M&&!M.finished)particleBurst(lx+rf(-3,3),6,lz+rf(-2,2),0xff9ff3);},260);setTimeout(()=>{if(M&&!M.finished)particleBurst(lx+rf(-4,4),5,lz,0x6bc5ff);},520);
       showTelop('<div><div class="tt-name">💥 ホームラン！</div><div class="tt-sub">'+esc(bt.name)+' — 推定飛距離'+Math.round(dist*3)+'m！ '+t.type.label+' '+t.speed+'km/h を完璧に捉えた！</div></div>',2300);
       {const btk=(M._boardTk=(M._boardTk||0)+1);drawBoard('ホームラン！',bt.name);setTimeout(()=>{if(M&&M._boardTk===btk)drawBoard('⚾⚾⚾',bt.name);},450);setTimeout(()=>{if(M&&M._boardTk===btk)drawBoard('ホームラン！',bt.name+' おめでとう！');},900);}}
     else if(outcome==='OUT'){sfx('out');}
     else{sfx('hit');exciteCrowd(0.35);}
     const lines={'1B':'ヒット！ '+esc(bt.name)+'が打ち返した！','2B':'ツーベース！ 打球が外野を破った！','3B':'スリーベース！ 長打炸裂！','HR':'ホームラン！！！ '+esc(bt.name)+'の完璧な一発がスタンドへ！','OUT':'打球が上がったが…野手のグラブへ。アウト。','ERR':'野手が弾いた！ 失策で打者走者が生きる！'};
     const flavor=(outcome==='OUT'||outcome==='HR')?'':(hitQ>=62?'芯を食った鋭い打球！ ':(hitQ<40?'詰まったが野手のいない所へ！ ':'')); // 打球の質で実況を分岐
     say('実況：'+flavor+lines[outcome]+'（'+t.type.label+' '+t.speed+'km/h）');
     if(outcome==='OUT'){const ob=M.outs;M.outs++;recPA(bt.id,r=>{r.ab++;});outPlayExtras(true,dist>=26,ob);}
     else if(outcome==='ERR'){ // 失策（E18）：安打にはならず、全走者1つ進塁
       recPA(bt.id,r=>{r.ab++;});const b=M.bases;let rr=0;if(b[2])rr=1;M.bases=[bt.id,b[0]||null,b[1]||null];
       if(rr){const wasAheadE=M.score.me>M.score.cpu;M.score.me+=rr;if(!wasAheadE&&M.score.me>M.score.cpu&&M.starter)M._leadPid=M.starter.id; // 失策での勝ち越しも勝ち投手判定の対象にする（犠飛経路と揃える。従来はこの経路だけ _leadPid が付かなかった）
       if(M.lines)M.lines.me[M.inning-1]=(M.lines.me[M.inning-1]||0)+rr;sayAdd('🎉 失策の間に1点！ スコア '+M.score.cpu+' - '+M.score.me);}
       updateRunners3D();}
     else applyOutcome('me',outcome);
     updateSB();
     if(checkGameEnd())return;
     paEnd();
  };
  addTween(0.85,p=>{if(!ballMesh)return;let by=1.2+Math.sin(p*Math.PI)*(outcome==='1B'||outcome==='OUT'?3.5:9);
     if(outcome==='1B'&&p>0.62)by=Math.max(0.16,Math.abs(Math.sin((p-0.62)*16))*1.1*(1-p)+0.14); // 人工芝で弾む
     ballMesh.position.set(lx*p,by,16.4+(lz-16.4)*p);},
   ()=>{
     if(outcome==='HR'){const repN=(M._hrReplayN=(M._hrReplayN||0)+1);banner('📺 リプレイ');sfx('cheer');setCam('follow');if(ballMesh)ballMesh.visible=true;
       addTween(repN>1?0.8:1.5,p=>{if(ballMesh)ballMesh.position.set(lx*p,1.2+Math.sin(p*Math.PI)*9,16.4+(lz-16.4)*p);},()=>{if(ballMesh)ballMesh.visible=false;finishHit();});return;}
     finishHit();
   });
}
function onSteal(){
  if(!M||M.finished)return;
  if(M.half!=='bottom'){toast('盗塁は攻撃の時だけだよ');return;}
  if(M.ballLive||M.busy){toast('投球中は盗塁できない（次の投球前に押してね）');return;} // 投球モーション中は走らない（状態のねじれ防止）。無反応にせず理由を出す
  if(M._stealLock){toast('盗塁は1球に1回まで（次の投球を待ってね）');return;} // 投球を挟まずに連続で走らせる（成功→即次の塁へ）のを防ぐ。ロックは startPitch で解除
  // リードランナー：三塁が空いていれば二塁走者、二塁が空いていれば一塁走者が走る
  let from=-1;
  if(M.bases[1]&&!M.bases[2])from=1;else if(M.bases[0]&&!M.bases[1])from=0;
  if(from<0){toast('盗塁できる走者がいない（進塁先が詰まっている）');return;}
  const rid=M.bases[from];
  if(typeof rid!=='number'){toast('タイブレークの自動走者は盗塁できない（実在の選手ではないため）');return;} // 延長タイブレークの二塁走者は仮の走者（true）。代走には明示ガードがあったのに盗塁は素通りし、誰の記録にもならない幽霊盗塁になっていた
  const runner=(typeof rid==='number')?S.players.find(p=>p.id===rid):null;
  const spd=runner?runner.run:55;
  const pSucc=stealProb(runner,spd);
  M._stealLock=true;
  M.bases[from]=null;
  if(Math.random()<pSucc){
    M.bases[from+1]=rid;if(typeof rid==='number'){(M.steals=M.steals||{});const sr=M.steals[rid]=M.steals[rid]||{sb:0,sbf:0};sr.sb++;} // 盗塁は他の成績と同じく試合終了時に一括反映する（従来は ss へ即書きで、継投時の途中セーブで未完の試合の盗塁だけが残る不整合があった）
    say('実況：走った！ 盗塁成功！ '+(runner?esc(runner.name)+'（走力'+spd+'）':'走者')+'が'+(from+2)+'塁へ！');sfx('hit');vib('0,30');feverAdd(8); /* IMP45 */
  }else{
    M.outs++;if(typeof rid==='number'){(M.steals=M.steals||{});const sr2=M.steals[rid]=M.steals[rid]||{sb:0,sbf:0};sr2.sbf++;} // 盗塁死も記録する（E7：成功率が後から分かるように）
    say('実況：盗塁失敗…タッチアウト！ あと少しだった。');sfx('out');
  }
  updateRunners3D();updateSB();
  if(M.outs>=3){ // 盗塁死で回終了（打席は未完のまま次回に持ち越し＝打順は進めない）
    if(checkGameEnd())return;
    M.balls=0;M.strikes=0;endHalf();
  }
}
function flushPitcherStats(){
  // 継投時：ここまでの投手成績を降板投手へ精算する（E3：回途中のアウトも現投手のものとして数える。旧実装は半回終了時の+3一括で付け替えがずれていた）
  const st=M&&M.starter;if(!st)return;
  (M._relievedStats=M._relievedStats||[]).push({id:st.id,ip:M.pit.outs+(M.outs-(M._pitCounted||0)),k:M.pit.k,er:M.pit.er}); // 降板投手の成績は ss へ即時確定せず、試合終了時に一括反映する（打撃・盗塁と同じタイミング。従来は継投直後のセーブで、無かったことになる試合の投手記録だけが残る不整合があった）
  (M._expPitchers=M._expPitchers||[]).push({id:st.id,outs:M.pit.outs+(M.outs-(M._pitCounted||0)),k:M.pit.k,er:M.pit.er}); // 降板投手の経験値用に投球内容を控える（E6）。自責点も控えて、投手MVPスコアの計算で降板分も差し引けるようにする（従来は現投手の自責しか引かれず、継投で荒れた試合ほど先発のMVPスコアが過大になっていた）
  M.pitGame=M.pitGame||{k:0,er:0};M.pitGame.k+=M.pit.k;M.pitGame.er+=M.pit.er; // チーム全体の当日投手成績（N28）
  M.pit={outs:0,k:0,er:0};M._pitCounted=M.outs;
  const nb=M.bases.filter(b=>b!=null&&b!==true).length;
  M._inheritedLeft=nb;M._inheritedIds=M.bases.filter(b=>b!=null&&b!==true);if(nb>0)M._inheritedPid=st.id; // 残した走者の得点は降板投手の自責点にする（E3）。走者を ID 単位でも追跡し、アウトで消えた分は inheritedRunnerOut で枠から外す。無走者での継投では前任の残り枠もここでリセットする
}
function reliefPitch(){
  if(!M||M.finished)return;
  if(M.half!=='top'){toast('継投は守備の時だけだよ');return;} // 無反応で終わらせず理由を出す（ボタン側も攻撃中は無効化済み）
  if(M.ballLive||M.busy||meterActive){toast('投球中は継投できない（投球の合間に押してね）');return;}
  if((M.relieved||0)>=2){toast('継投は1試合2回まで');return;}
  const used=new Set([M.starter.id].concat(M._usedPitchers||[]));
  const cand=starterPool().filter(p=>!(p.inj>0)&&!used.has(p.id)).sort((a,b)=>pitOverall(b)-pitOverall(a))[0]; // 二刀流も継投候補に入る
  if(!cand){toast('代われる投手がいない（控え投手不足）');return;}
  flushPitcherStats();
  M._usedPitchers=(M._usedPitchers||[]).concat([M.starter.id]);
  const oldName=M.starter.name;
  M.starter=cand;M.myPitches=0;M.restFatigue=0;M._prevMyPitch=null;M.relieved=(M.relieved||0)+1; // 配球記憶は投手個人のものなので継投でリセットする（相手継投側と揃える） // 休養不足ペナルティは先発本人のものなので、フレッシュな継投投手には引き継がない
  say('実況：投手交代！ '+esc(oldName)+' に代わって '+esc(cand.name)+' がマウンドへ！ フレッシュな腕に託す！');
  toast('🔄 継投：'+cand.name+' 登板');sfx('level');vib('0,30');
  buildStadium();renderPitchButtons();updateSB();save();
}
function pinchRunFrom(){ // 代走の対象走者：タイブレークの自動走者（true）は候補から除き、実在走者（数値 id）の中から二塁→一塁→三塁の優先で選ぶ（従来は二塁の仮走者を見た時点で全体を無効化し、一塁の実在走者にも代走を出せなかった）
  if(!M||!M.bases)return -1;const pri=[1,0,2];for(let i=0;i<3;i++){if(typeof M.bases[pri[i]]==='number')return pri[i];}return -1;
}
function pinchRun(){ // 代走（N7）：俊足の控えを走者に入れ、その打順も引き継ぐ。1試合1回まで
  if(!M||M.finished||M.half!=='bottom')return;
  if(M.pinchRunUsed){toast('代走は1試合1回まで');return;}
  if(M.ballLive||M.busy){toast('投球中は代走できない（次の投球前に押してね）');return;}
  const from=pinchRunFrom();
  if(from<0){toast(M.bases.some(b=>b)?'タイブレークの自動走者には代走を出せない':'代走を出せる走者がいない');return;} // 延長タイブレークの二塁走者は仮の走者（true）で実在の選手ではない
  const rid=M.bases[from];
  const runner=S.players.find(p=>p.id===rid);
  const bench=S.players.filter(pl=>pl.kind==='B'&&!(pl.inj>0)&&!M.lineup.includes(pl)).sort((a,b)=>b.run-a.run)[0];
  if(!bench){toast('使える代走がいない');return;}
  if(runner&&bench.run<=runner.run+4){toast('代走より現走者が速い（温存）');return;}
  const idx=M.lineup.findIndex(p=>p.id===rid);
  if(idx>=0)M.lineup[idx]=bench;
  M.bases[from]=bench.id;M.pinchRunUsed=true;
  if(M.fieldAssign&&idx>=0){M.fieldAssign[bench.id]=M.fieldAssign[rid];delete M.fieldAssign[rid];}
  toast('代走！ '+bench.name+'（走力'+bench.run+'）が'+(from+1)+'塁へ');say('実況：ここで代走、俊足の'+esc(bench.name)+'！');
  updateRunners3D();updateSB();nextPARefreshCard();vib('0,30');
}
function pinchHit(){
  if(!M||M.finished||M.half!=='bottom')return;
  if(M.pinchUsed){toast('代打は1試合1回まで');return;}
  if(M.ballLive||M.busy){toast('投球中は代打できない（次の投球前に押してね）');return;} // 投球モーション中（ボールがまだ手元にある間）も交代させない。従来は ballLive だけ見ていて、モーション途中で打者が入れ替わりカウントと打者がずれることがあった（代走は busy も見ていた非対称の解消）
  const cur=curMyBatter();
  const bench=S.players.filter(pl=>pl.kind==='B'&&!pl.retired&&!(pl.inj>0)&&!M.lineup.includes(pl))
    .sort((a,b)=>(b.meet+b.pow)-(a.meet+a.pow))[0];
  if(!bench){toast('使える代打がいない');return;}
  if(bench.meet+bench.pow<=cur.meet+cur.pow+4){toast('代打より現打者が上だ（温存）');return;}
  const idx=M.lineup.indexOf(cur);M.lineup[idx]=bench;M.pinchUsed=true;
  if(M.fieldAssign&&M.fieldAssign[cur.id]){M.fieldAssign[bench.id]=M.fieldAssign[cur.id];delete M.fieldAssign[cur.id];} // 代打も代走と同じく守備位置を引き継ぐ（従来は引き継がず、打者カードの守備表示が代打自身の本職に戻って実態とずれていた）
  toast('代打！ '+bench.name+' が打席へ');say('実況：ここで代打、'+esc(bench.name)+'！ 勝負に出た！');
  refreshBatterMesh();nextPARefreshCard();vib('0,30');
}
function nextPARefreshCard(){const bt=curMyBatter();const myToday=(M&&M.pa)?M.pa[bt.id]:null;
  $('batter-card').innerHTML='<img class="portrait-s" alt="'+esc(bt.name)+'の似顔絵" src="'+drawPortrait(bt.team?bt:Object.assign({},bt,{team:'スターズ'}))+'">打者：<b>'+esc(bt.name)+'</b>（'+esc(bt.pos)+'） '+rankBadge(bt)+((bt.form>=2)?' 🔥絶好調':(bt.form<=-2)?' ❄絶不調':'')+'<br>ミート'+bt.meet+' パワー'+bt.pow+' Lv'+bt.lv+' <span style="white-space:nowrap">｜守備：'+esc(M&&M.fieldAssign&&M.fieldAssign[bt.id]?M.fieldAssign[bt.id]:bt.pos)+'</span>'+(myToday&&myToday.ab?'｜今日：'+myToday.ab+'打数'+myToday.h+'安打':'')+'<br>今季：打率 '+avgText(bt)+' 本'+bt.ss.hr+' 打点'+bt.ss.rbi+(bt.skill?'<br><span class="rare">特技：'+esc(bt.skill)+'</span>':'')+stealInfoHtml()+ondeckHtml('me')+oppPitchInfoHtml(); // 代打・代走後の再描画でも通常の打者カードと同じく「今日の成績」と相手投手の疲労を出す（従来は交代直後だけ消えていた）
  updateSB(); // 代打交代直後に盗塁ボタンの可否も新しい走者/打順で同期する
}
/* --- 守備：投球 --- */
let meterPos=0,meterActive=false,meterT0=0,selPitch='fast';
let aimZone=null; // 狙うコース（C6）：{c:0左/1真ん中/2右, r:0高め/1真ん中/2低め}、nullはおまかせ
const AIM_NAMES=['左上','上','右上','左','真ん中','右','左下','下','右下'];
function renderAimGrid(){
  const z=$('aim-zone'),g=$('aim-grid');if(!z||!g)return;
  z.classList.remove('hidden');
  g.innerHTML=[0,1,2].map(r=>[0,1,2].map(c=>'<button class="aim-cell'+(aimZone&&aimZone.c===c&&aimZone.r===r?' sel':'')+'" aria-label="狙い：'+AIM_NAMES[r*3+c]+'" aria-pressed="'+((aimZone&&aimZone.c===c&&aimZone.r===r)?'true':'false')+'" onclick="chooseAim('+c+','+r+')">'+(aimZone&&aimZone.c===c&&aimZone.r===r?'🎯':'・')+'</button>').join('')).join(''); // セルの中身は記号だけなので、読み上げ用に位置名のラベルを付ける
}
function doIBB(){ // 敬遠（E11）：強打者を避けて塁を埋める選択肢
  if(!M||M.finished||M.half!=='top')return;
  if(M.busy||meterActive){toast('投球の合間じゃないと敬遠できない（球種を選ぶ前に押してね）');return;} // 球種選択後に押しても無反応だったのを、理由表示に変える
  if(M._ibbLock){toast('敬遠は次の打席まで待ってね');return;} // 打席が切り替わるまでの間に連打されると、次の打者までまとめて歩かせてしまうのを防ぐ（ロックは nextPA で解除）
  M._ibbLock=true;
  M.myPitches=(M.myPitches||0)+4;
  say('実況：敬遠！ '+esc(curCpuBatter().name)+' との勝負を避けて塁を埋めた。');
  sfx('ui');applyOutcome('cpu','BB');paEnd();
}
function chooseAim(c,r){
  if(aimZone&&aimZone.c===c&&aimZone.r===r)aimZone=null;else aimZone={c,r};
  renderAimGrid();sfx('ui');
  toast(aimZone?('🎯 狙い：'+AIM_NAMES[r*3+c]+(c===1&&r===1?'（真ん中は打たれやすい！）':'（隅狙い：空振り↑・被弾リスク↑）')):'🎯 狙いはおまかせに戻した');
}
function tickMeter(now){
  if(!meterActive)return;
  const per=1100/Math.max(1,speedMul||1);const ph=((now-meterT0)%per)/per; meterPos=ph<0.5?ph*200:(1-ph)*200;
  const n=$('meter-needle');if(n){n.style.left=meterPos+'%';const inGold=Math.abs(meterPos-50)<=7;n.style.background=inGold?'#ffd94d':'#ff3b30';n.style.boxShadow=inGold?'0 0 12px rgba(255,217,77,.95)':'0 0 8px rgba(255,59,48,.9)';} // 金ゾーン内では針が金色に光る
}
function myPitches(){
  const p=M.starter;const list=[{k:'fast',label:'ストレート '+Math.round(118+p.vel*0.42)+'km'}];
  if(p.brk>=34)list.push({k:'changeup',label:'チェンジアップ'});
  if(p.brk>=40)list.push({k:'curve',label:'カーブ'});
  if(p.brk>=46)list.push({k:'cutter',label:'カットボール'});
  if(p.brk>=52)list.push({k:'slider',label:'スライダー'});
  if(p.brk>=58)list.push({k:'sinker',label:'シンカー'});
  if(p.brk>=64)list.push({k:'fork',label:'フォーク'});
  if(p.brk>=70)list.push({k:'split',label:'スプリット'});
  if(p.brk>=78)list.push({k:'knuckle',label:'ナックル'});
  if(p.vel>=68)list.push({k:'shoot',label:'シュート'});
  if(p.skill==='変化球の鬼'&&!list.find(x=>x.k==='fork'))list.push({k:'fork',label:'フォーク(特技)'});
  return list;
}
function renderPitchButtons(){
  const list=myPitches();if(!list.find(x=>x.k===selPitch))selPitch='fast';
  $('pitch-select').innerHTML='<button class="pitch-btn rec" onclick="chooseRecommendedPitch()">⭐ おすすめ配球</button>'+list.map((x,xi)=>'<button class="pitch-btn '+(x.k===selPitch?'sel':'')+'" aria-pressed="'+(x.k===selPitch)+'" title="数字キー '+(xi+1)+' でも選べる" onclick="choosePitch(\''+x.k+'\')"><span class="small" aria-hidden="true">'+(xi+1)+'</span> <i class="pdot" style="background:#'+(PITCH_COLORS[x.k]||0xffffff).toString(16).padStart(6,'0')+'"></i>'+x.label+'</button>').join(''); // IMP35-7: 球種ボタンに数字キー番号を表示する（キーボードの 1〜9 でも選べるようにした） // IMP45: 先頭におすすめ配球も置く
  // 横スクロール位置はリセットしない（従来は再描画のたびに先頭へ戻り、スマホで球種リストをスクロールして端の球種を選ぶと、選んだ瞬間にリストが先頭へ飛んで選択中の球種が画面外へ消えた）
  $('meter-wrap').classList.add('hidden');$('btn-throw').classList.add('hidden');
  {const az=$('aim-zone');if(az)az.classList.add('hidden');} /* IMP45: 狙いグリッドは球種を選ぶまで出さず、守備開始時の情報量を減らす */
  const ibb=$('btn-ibb');if(ibb)ibb.classList.remove('hidden');
}
function chooseRecommendedPitch(){ /* IMP45: 球種・狙い・メーターを1タップで開始し、毎球の判断疲れを減らす */
  if(!M||M.finished||M.half!=='top'||M.busy||meterActive)return;
  const list=myPitches(),have=k=>list.some(x=>x.k===k),bt=curCpuBatter();let prefs,aim,label;
  if(M.balls>=3){prefs=['fast','cutter','sinker'];aim={c:1,r:1};label='四球回避でストライク優先';}
  else if(M.strikes>=2){prefs=['fork','split','slider','changeup','curve'];aim={c:Math.random()<0.5?0:2,r:2};label='決め球で低めの変化球';}
  else if((bt.pow||0)>=75){prefs=['slider','changeup','cutter','curve','sinker'];aim={c:Math.random()<0.5?0:2,r:2};label='強打者には低めの変化球';}
  else if((bt.meet||0)>=75){prefs=['fork','split','sinker','changeup','slider'];aim={c:Math.random()<0.5?0:2,r:1};label='巧打者には落ちる球';}
  else{prefs=['slider','cutter','fast','sinker','curve'];aim={c:Math.random()<0.5?0:2,r:1};label='前球と違う球種で的を絞らせない';}
  const chosen=prefs.find(k=>have(k)&&k!==M._prevMyPitch)||prefs.find(have)||'fast';
  aimZone=aim;choosePitch(chosen);toast('⭐ おすすめ：'+label,2200);
}
function choosePitch(k){
  if(M&&M.busy)return; // 投球の飛翔中に球種を選び直せると、飛んでいる球の判定が選び直した球種・狙いで計算される食い違いが起きるため、投球中は受け付けない
  selPitch=k;renderPitchButtons();
  const pt=PITCH_TYPES.find(x=>x.k===k);
  if(pt)$('pitch-info').innerHTML='球種：'+pt.label+'（'+pt.spd[0]+'〜'+pt.spd[1]+'km/h）'+(pt.flutter?' ふらふら揺れる魔球':pt.drop?' 鋭く落ちる':pt.brk?' 大きく曲がる':pt.k==='fast'?' 真っ向勝負':' 小さく鋭く曲がる'); // 選んだ球種の情報を出す
  $('meter-wrap').classList.remove('hidden');$('btn-throw').classList.remove('hidden');
  renderAimGrid(); /* IMP45: 球種を選んだ段階で初めて狙いグリッドを出す */
  meterActive=true;meterT0=performance.now();
  updateSB(); // メーター計測中は継投・敬遠ボタンを無効表示に切り替える
}
function onThrow(){
  if(!meterActive||!M||M.finished)return;
  if(M.busy)return; // 既に投球が飛翔中なら二重に投げない（球種選び直しのガードと対で、判定の二重化を防ぐ）
  meterActive=false;M.busy=true;
  $('btn-throw').disabled=true;
  const dist=Math.abs(meterPos-50);
  const quality=dist<=7?'perfect':dist<=17?'good':dist<=30?'ok':'bad';
  M._throwPitch=selPitch;M._throwAim=aimZone?{c:aimZone.c,r:aimZone.r}:null; // 判定は「投げた瞬間」の球種と狙いで行う（飛翔中に狙いを変えても今の1球には効かない）
  if(quality==='perfect'){banner('完璧な1球！');flash();}
  const p=M.starter;
  const scat=(quality==='bad'?0.42:quality==='ok'?0.22:quality==='good'?0.12:0.05)*(1.25-(p.ctl||50)*0.006); // 制球が高いほど狙った所から散らばらない（C3）
  let tx,ty;
  if(aimZone){tx=(aimZone.c-1)*0.55+rf(-scat,scat);ty=1.2-(aimZone.r-1)*0.45+rf(-scat,scat)*0.8;} // 狙うコースを中心に投げる（C6）
  else if(quality==='bad'){tx=rf(-1,1);ty=rf(0.4,2);}
  else{tx=rf(-0.45,0.45);ty=rf(0.75,1.65);}
  M._lastZone={tx,ty};
  const pt=PITCH_TYPES.find(x=>x.k===selPitch)||PITCH_TYPES[0];
  setCam('pitch');
  pitchMotion(P3.pitcher,nameHash(p.name)%3,M.bases.some(b=>b),()=>{
    if(!M||M.finished)return;
    if(ballMesh)ballMesh.visible=true;
    addTween(0.55,pr=>{
      const bx=Math.sin(Math.pow(pr,pt.late||1.7)*Math.PI)*(pt.brk||0)*0.85+tx*pr+(pt.flutter?Math.sin(pr*23+1.7)*0.09*pr:0);
      let by=1.35+(ty-1.35)*pr; if(pt.drop)by-=Math.sin(Math.max(0,pr-0.55)*Math.PI)*pt.drop;
      if(ballMesh){ballMesh.position.set(bx,by,0.4+16.6*pr);ballMesh.rotation.x=pr*(pt.spin||10);ballMesh.rotation.z=(pt.brk||0)*2*pr;}
    },()=>{
      if(ballMesh)ballMesh.visible=false;$('btn-throw').disabled=false;
      resolveCpuPitch(quality);
    },undefined,'pitch');
  });
}
function resolveCpuPitch(quality){
  if(!M||M.finished)return; // 飛翔中に棄権して試合が終了済みなら、解決結果を後から書き込まない
  const throwPitch=M._throwPitch||selPitch, throwAim=(M._throwAim!==undefined)?M._throwAim:aimZone; // 判定に使う球種・狙いは投げた瞬間に固定したもの（飛翔中の変更は次球から）
  $('pitch-info').innerHTML='あなたの投球（'+((PITCH_TYPES.find(x=>x.k===throwPitch)||{}).label||throwPitch)+'）'+(M._lastZone?zoneHtml(M._lastZone):'');
  // 相手の作戦（E14）：俊足走者の盗塁と、終盤接戦での送りバントが投球前に解決される。判定は打席に1回だけ（従来は1球ごとの抽選で、複数球の累積により盗塁・バントが過頻になっていた）
  if(M._tacticPA!==(M.inning+'-'+M.half+'-'+M.ci)){M._tacticPA=M.inning+'-'+M.half+'-'+M.ci;
  { // 盗塁は2アウトでもあり得る（失敗すればチェンジだが、得点圏へ進む価値がある。従来は送りバントと一緒の「2アウト未満」括りで2アウト盗塁が一切起きなかった）。バントだけは2アウトでは成立しないので下で個別に絞る
    const sf=M.bases[1]&&!M.bases[2]?1:(M.bases[0]&&!M.bases[1]?0:-1);
    if(sf>=0){const rid=M.bases[sf];const rn=(typeof rid==='string')?M.opp.batters.find(x=>x.id===rid):null;
      if(rn&&rn.run>=72&&Math.random()<0.28){
        M.myPitches++; // 盗塁で解決した1球も、実際に投げた球として球数に数える（暴投・死球と同じ扱い。従来はこの分岐だけ球数が増えず、自軍投手の疲労判定が遅れた）
        M.bases[sf]=null;
        if(Math.random()<stealProb(rn,rn.run)+(quality==='perfect'?-0.15:quality==='good'?-0.07:quality==='bad'?0.07:0)){M.bases[sf+1]=rid;say('実況：相手が盗塁！ '+esc(rn.name)+' がスタートを切った！');sfx('hit');} // 成功率は自軍と同じ stealProb で（特技「韋駄天」の+8%も相手に効く。従来は自前の式で特技が無視されていた）
        else{M.outs++;inheritedRunnerOut(rid);say('実況：盗塁を刺した！ 相手の足を封じた！');sfx('out');} // 盗塁死した走者が継投の残し走者なら、自責枠からも外す
        updateRunners3D();updateSB();
        // 盗塁は投球前のプレーなので打席は続く（従来は paEnd で打順まで進み、打席の打者が打数も付かずに消えていた。自軍の onSteal と扱いを揃える）
        if(M.outs>=3){if(checkGameEnd())return;M.balls=0;M.strikes=0;endHalf();return;}
        M.busy=false;updateSB();renderPitchButtons();return;
      }}
    const cb0=curCpuBatter();
    const buntP=(M.bases[0]&&!M.bases[1])?0.3:((M.bases[1]&&!M.bases[0]&&!M.bases[2])?0.2:0); // 二塁走者のみ（送れば三塁＝犠飛圏）の場面でも相手がバントする（自軍の犠打は全走者対応なのに、相手は一塁走者のみ場面限定だった）
    if(M.outs<2&&buntP>0&&M.inning>=M.maxInn-1&&Math.abs(M.score.me-M.score.cpu)<=1&&cb0.meet>=55&&Math.random()<buntP){ // 送りバントは2アウトでは成立しない（打者アウトでチェンジ）ので、盗塁と違って2アウト未満だけ
      M.myPitches++; // バントで解決した1球も球数に数える（相手盗塁の分岐と揃える）
      say('実況：相手が送りバント！ 走者を進めてきた。');applyOutcome('cpu','SAC');paEnd();return;
    }
  }
  }
  if(quality==='bad'&&M.bases.some(b=>b)&&Math.random()<0.07){ // 暴投（E18）：大きく逸れた球が後ろへ転がる
    M.myPitches++;if(M.balls<3)M.balls++; // IMP42-7: 暴投もボールカウントへ加算する（自軍打者側の暴投と同じ扱い。3ボール時は四球化させないガードも揃える。従来は球数だけ増えてカウント表示と実態がずれ、相手打者だけ暴投で四球にならなかった） // 実際に投げた球なので球数に数える（従来は通常投球の加算より前に return し、疲労にも配球記憶にも残らなかった）
    let runs=0;const wpRid=M.bases[2];const nb=[null,M.bases[0],M.bases[1]];if(M.bases[2])runs=1;M.bases=nb; // 暴投で生還するのは三塁走者（自責のID配分用に付け替える前に控える）
    if(runs){const wasCpuAheadW=M.score.cpu>M.score.me;M.score.cpu++;if(!wasCpuAheadW&&M.score.cpu>M.score.me&&M.starter)M._cpuLeadPid=M.starter.id; // 暴投での勝ち越しも敗戦投手判定の対象にする（従来はこの経路だけ _cpuLeadPid が付かず、最終投手に敗戦が付くことがあった）
    chargeCpuEr(1,wpRid!=null?[wpRid]:null);M.teamEr=(M.teamEr||0)+1;if(M.lines)M.lines.cpu[M.inning-1]=(M.lines.cpu[M.inning-1]||0)+1;} // 暴投の1点も通常の得点と同じ自責配分にする（犠飛経路と揃える）
    say('実況：暴投！ 球が大きく逸れて走者が進んだ！'+(runs?' 1点入った…':''));sfx('out');updateRunners3D();M.busy=false;updateSB();renderPitchButtons();return;
  }
  if(quality==='bad'&&Math.random()<0.05){ // 死球（自軍打者には calledPitch 側で起きるのに、相手打者には一生起きなかった非対称の解消。大きく逸れた球の一部が打者に当たる）
    M.myPitches++; // 死球も投げた1球として球数に数える（暴投と同じ扱い。自軍打者への死球は相手球数が先に加算されるのと対称に）
    say('実況：死球！ 荒れた球が相手打者に当たった…');sfx('hit');vib('0,40');
    $('pitch-info').innerHTML='あなたの投球（死球）'+(M._lastZone?zoneHtml(M._lastZone):'');
    applyOutcome('cpu','BB');updateSB();paEnd();return;
  }
  const cb=curCpuBatter(),p=M.starter;
  const diff=(overall(cb)-overall(p))*0.004;
  M.myPitches++;
  let contactP={perfect:0.22,good:0.31,ok:0.39,bad:0.49}[quality]+diff+((M.myPitches>fatigueAt(M.starter)-(M.restFatigue||0))?0.05:0)-((p.form||0)*0.006); // 球数疲労と調子（休養不足は疲労開始が早まる＝E16）
  if(throwPitch==='knuckle'||throwPitch==='split')contactP-=0.04;else if(throwPitch==='changeup'||throwPitch==='sinker')contactP-=0.03;else if(throwPitch==='fast')contactP+=0.01; // 球種の打ちにくさ
  let strikeP={perfect:0.47,good:0.36,ok:0.28,bad:0.18}[quality]-diff*0.5;
  // 投手能力の直接反映（C3）：球速は打たれにくさ、変化は空振りの取りやすさに効く
  contactP-=(p.vel-60)*0.0006;strikeP+=(p.brk-60)*0.0008;
  // 特技の実効化（C1）
  if(p.skill==='奪三振王')strikeP+=0.05;
  if(p.skill==='豪速球'){strikeP+=0.03;contactP-=0.02;}
  if(p.skill==='お化けフォーク'&&throwPitch==='fork')contactP-=0.06;
  if(p.skill==='勝負強い'&&M.inning>=M.maxInn-1&&Math.abs(M.score.me-M.score.cpu)<=1)contactP-=0.04;
  if(M.lineup.some(pl=>pl.skill==='守備職人'))contactP-=0.02; // 守備職人がいるチームは打球が野手の正面に飛びやすい
  if(cb.skill==='安打製造機')contactP+=0.02;
  if(cb.skill==='神の目')strikeP-=0.03;
  // 守備位置の本職外ペナルティ（C2）
  contactP+=(M.defMismatch||0)*0.008;
  // 狙うコースの効果（C6）：隅は空振りを取れるが芯を食うと痛打、真ん中は打たれやすい
  if(throwAim){
    if(throwAim.c===1&&throwAim.r===1){contactP+=0.06;strikeP+=0.01;}
    else{strikeP+=0.05;contactP-=0.02;}
  }
  // 配球の記憶（E12）：同じ球種の連投は読まれ、速球→変化球の緩急は効く
  if(M._prevMyPitch){if(M._prevMyPitch===throwPitch)contactP+=0.02;else if(M._prevMyPitch==='fast'&&(throwPitch==='changeup'||throwPitch==='fork'||throwPitch==='split'))contactP-=0.02;}
  M._prevMyPitch=throwPitch;
  contactP=clamp(contactP,0.05,0.85);strikeP=clamp(strikeP,0.03,0.8);
  const r=Math.random();
  if(r<contactP){
    if(Math.random()<0.32){ // ファウル
      if(Math.random()<0.13){M.outs++;recCpuPA(cb.id,r=>{r.ab++;});say('実況：ファウルフライを野手が捕った！ アウト。');sfx('catch');updateSB();paEnd();return;} // 相手のファウルフライもアウトになる（E19）。凡退・三振と同じく打数を記録する（従来はここだけ記録がなく、その打者の打席が消えていた）
      if(M.strikes<2)M.strikes++;say('実況：ファウルで粘る相手打者。');M.busy=false;updateSB();renderPitchButtons();return;
    }
    // 打たれた
    let outcome;const hrP=clamp((cb.pow-55)*0.004+(quality==='bad'?0.09:0)+(throwAim&&!(throwAim.c===1&&throwAim.r===1)?0.03:0)+(cb.skill==='パワーヒッター'?0.02:0),0.01,0.26); // 隅狙いは芯を食うと痛打（C6）／相手の特技も反映（C1）
    const x=Math.random();
    if(x<hrP)outcome='HR';else if(x<hrP+0.10)outcome='2B';else if(x<hrP+0.12)outcome='3B';else if(x<hrP+0.32)outcome='1B';else outcome='OUT';
    if(outcome==='OUT'){const myDefAvg=M.lineup.length?M.lineup.reduce((s,pl)=>s+(pl.def||50),0)/M.lineup.length:55; // 相手打者も失策で出塁できるようにする（自軍打者の ERR と対称に。自軍の平均守備が低いほど起きやすい）
      if(Math.random()<clamp(0.02+(60-myDefAvg)*0.0004,0.01,0.05))outcome='ERR';}
    setCam('follow');
    const dir=rf(-0.9,0.9),dist=outcome==='HR'?40:rf(16,34);
    chaseBall(Math.sin(dir)*dist,16.4-Math.cos(dir)*dist,0.8,outcome==='OUT');
    if(ballMesh)ballMesh.visible=true;
    addTween(0.8,pr=>{if(ballMesh)ballMesh.position.set(Math.sin(dir)*dist*pr,1.2+Math.sin(pr*Math.PI)*7,16.4-Math.cos(dir)*dist*pr);},()=>{
      if(ballMesh)ballMesh.visible=false;setCam('pitch');
      if(!M||M.finished)return; // 飛翔中に棄権して試合が終了済みなら、結果を後から書き込まない（自軍側 finishHit と同じガード。従来は相手打球だけ無防備で、終了済み試合のスコア・打数・実況が裏で書き換わった）
      if(outcome==='HR'){banner('打たれた…ホームラン');sfx('out');}
      else if(outcome==='ERR'){sfx('hit');say('実況：野手が弾いた！ 失策で相手打者が生きる！'); // 失策出塁（自軍側の ERR と同じ扱い：安打にはならず、全走者1つ進塁）
        recCpuPA(cb.id,r=>{r.ab++;});const bE=M.bases;const errRid=bE[2];let rrE=0;if(bE[2])rrE=1;M.bases=[cb.id!=null?cb.id:true,bE[0]||null,bE[1]||null];
        if(rrE){inheritedRunnerOut(errRid);const wasCE=M.score.cpu>M.score.me;M.score.cpu++;if(!wasCE&&M.score.cpu>M.score.me&&M.starter)M._cpuLeadPid=M.starter.id;M.teamEr=(M.teamEr||0)+1;if(M.lines)M.lines.cpu[M.inning-1]=(M.lines.cpu[M.inning-1]||0)+1;sayAdd('失策の間に相手に1点… スコア '+M.score.cpu+' - '+M.score.me);}
        updateRunners3D();}
      else if(outcome==='OUT'){sfx('catch');say('実況：打ち取った！ '+esc(cb.name)+'を凡退！');const ob=M.outs;M.outs++;recCpuPA(cb.id,r=>{r.ab++;});outPlayExtras(false,dist>=26,ob);}
      else{sfx('hit');say('実況：打たれた、'+(outcome==='1B'?'ヒット':outcome==='2B'?'ツーベース':'スリーベース')+'。');}
      if(outcome!=='OUT'&&outcome!=='ERR')applyOutcome('cpu',outcome);
      updateSB();if(checkGameEnd())return;paEnd();
    });
    return;
  }
  if(r<contactP+strikeP){
    M.strikes++;sfx('whiff');
    if(M.strikes>=3){say('実況：三振！！ '+esc(p.name)+'が吠えた！');M.pit.k++;M.teamK++;M.outs++;recCpuPA(cb.id,r=>{r.ab++;});banner('三振！');vib('0,40,30,40');umpPunch();exciteCrowd(0.5);{const gsk=M.gameStats[p.id]=M.gameStats[p.id]||{h:0,hr:0,rbi:0,k:0};gsk.k++;}feverAdd(14); /* IMP45 */ updateSB();paEnd();return;}
    say('実況：ストライク！ 相手は手が出ない。');M.busy=false;updateSB();renderPitchButtons();return;
  }
  M.balls++;sfx('catch');
  if(M.balls>=4){say('実況：フォアボールを与えた…');applyOutcome('cpu','BB');updateSB();paEnd();return;}
  say('実況：ボール。際どいコースを外した。');M.busy=false;updateSB();renderPitchButtons();
}
function hidePitchUI(){ // シミュ/試合終了時に投球中UI（カーソルゾーン・投球中表示・ゾーン枠）を残さない
  $('pitch-coming').classList.add('hidden');$('cursor-zone').classList.add('hidden');
  if(P3.zoneFrame)P3.zoneFrame.visible=false;if(P3.targetRing)P3.targetRing.visible=false;
  meterActive=false; // メーター計測中にシミュ/終了へ進んでも、針の計測状態を持ち越さない
  const mw=$('meter-wrap');if(mw)mw.classList.add('hidden'); // 球種を選んだ直後（メーター表示中）にシミュすると、メーターとリリースボタンが攻撃画面の上に残っていた
  const tb=$('btn-throw');if(tb){tb.disabled=false;tb.classList.add('hidden');} // 投球アニメの途中でシミュすると tween の完了処理（disabled解除）が呼ばれず、次に球種を選んでもリリースボタンが押せないままになるソフトロックを防ぐ
}
/* --- シミュレーション --- */
function clearFxSprites(){if(!scene)return;[...scene.children].forEach(o=>{if(o.userData&&o.userData.fx){scene.remove(o);disposeObj3D(o);}});} // tween の done でしか後始末されない演出スプライト（風船・花火）は、シミュの tween 全消しで空中凍結して残り続けたため、タグ付きを一括で片付ける
function simOutcomePA(side){
  const outsB=M.outs; // 打席開始時点のアウト数（犠飛の成立判定に使う）
  // 1打席分を確率だけで解決（配分：アウト約66% / 四球7% / 単打17% / 二塁打4.5% / 三塁打0.5% / 本塁打 約5%）
  // 旧配分は残り全部が本塁打で、力差が開くと1試合18失点級の大味な試合になっていた
  let outcome;const x=Math.random();
  // 対決専用の力関係（E1/E9）：打者はミート+パワー、投手は球速+制球+変化の平均で比べる。旧実装は相手打席だけ符号が逆で「自軍先発が強いほど打たれる」逆転バグだった
  const btX=side==='me'?curMyBatter():curCpuBatter(),ptX=side==='me'?M.opp.pitcher:M.starter;
  let adv=(((btX.meet+btX.pow)/2)-((ptX.vel+ptX.ctl+ptX.brk)/3))*0.0025+((btX.form||0)*0.008)-((ptX.form||0)*0.006); // IMP40-9: シミュでも調子を手動と同じ係数で効かせる // 係数は得点水準に合わせて緩めに（0.004だと実在選手主体の相手が両面で強く出過ぎて0-0級になる）
  {const fatX=fatigueAt(ptX),pitX=side==='me'?(M.oppPitches||0):(M.myPitches||0); // シミュでも投手の疲労を打者側の有利として効かせる（手動の疲労補正と同軸。従来は sim だけ先発が何球投げても同じ確率だった）
   if(pitX>fatX)adv+=Math.min(0.06,(pitX-fatX)*0.0025);
   if(side!=='me'&&(M.restFatigue||0)>0){const rfX=fatigueAt(ptX)-M.restFatigue;if(pitX>rfX)adv+=Math.min(0.06,(pitX-rfX)*0.0025);}} // IMP40-9: 自軍先発の休養不足もシミュで疲労開始を早める（手動だけ効いていた）
  const outP=clamp(0.66-adv,0.56,0.76);
  if(side==='me'){M.oppPitches=(M.oppPitches||0)+ri(3,5);
    if(!M.opp._relieved&&M.opp.reliever&&(M.oppPitches||0)>fatigueAt(M.opp.pitcher)+30){M.opp.pitcher=M.opp.reliever;M.opp._relieved=true;M.oppPitches=0;M._prevCpuPitch=null;M.pitchLog=[];say('実況：相手が継投。'+esc(M.opp.reliever.name)+' が登板。');}} // シミュ中も相手が継投する（手動の startPitch と同じ条件・_relieved フラグ共有。従来は sim 経路では一生起きなかった）
  else {M.myPitches=(M.myPitches||0)+ri(3,5); // シミュでも球数を進め、疲労が手動再開時に残る（E8）
    if((M.relieved||0)<2&&M.myPitches>fatigueAt(M.starter)+30){const usedS=new Set([M.starter.id].concat(M._usedPitchers||[]));const candS=starterPool().filter(pl=>!(pl.inj>0)&&!usedS.has(pl.id)).sort((a,b)=>pitOverall(b)-pitOverall(a))[0];
      if(candS){say('実況：継投。'+esc(candS.name)+' がマウンドへ。');flushPitcherStats();M._usedPitchers=(M._usedPitchers||[]).concat([M.starter.id]);M.starter=candS;M.myPitches=0;M.restFatigue=0;M._prevMyPitch=null;M.relieved=(M.relieved||0)+1;}}} // シミュでも自軍が継投する（相手側は sim でも継投していたのに、自軍は先発が常に完投扱いで控え投手が育たなかった。上限2回・精算は手動 reliefPitch と同じ経路）
  const hrP=clamp(1-outP-0.29-Math.max(0,(S.stadiumLv||1)-5)*0.01,0.02,0.09); // IMP40-9: 球場フェンス（Lv6以上で本塁打減）もシミュへ反映する（手動だけ効き、球場パネルの説明と食い違っていた） // 本塁打は最大でも9%に抑え、余りは単打へ回す
  const b1P=Math.max(0.05,(1-outP)-0.07-0.045-0.005-hrP); // 単打＝残り（四球7%・二塁打4.5%・三塁打0.5%・本塁打hrPを引いた分）
  let cum=outP;
  if(x<cum)outcome=Math.random()<0.24?'K':'OUT';
  else if(x<(cum+=0.07))outcome='BB';
  else if(x<(cum+=b1P))outcome='1B';
  else if(x<(cum+=0.045))outcome='2B';
  else if(x<(cum+=0.005))outcome='3B';
  else outcome='HR';
  if(outcome==='OUT'){const defAvgX=side==='me'?((M.opp&&M.opp.batters&&M.opp.batters.length)?M.opp.batters.reduce((s,pl)=>s+(pl.def||50),0)/M.opp.batters.length:55):(M.lineup.length?M.lineup.reduce((s,pl)=>s+(pl.def||50),0)/M.lineup.length:55);if(Math.random()<clamp(0.02+(60-defAvgX)*0.0004,0.01,0.05))outcome='ERR';} // シミュでも失策出塁を起こす（手動と同じ守備平均連動の式。従来は sim にだけ ERR がなく、守備力がシミュでは無意味だった）
  if(side==='me'){
    const bt=curMyBatter();
    if(outcome==='ERR'){recPA(bt.id,r=>{r.ab++;});const bE=M.bases;const rrE=bE[2]?1:0;M.bases=[bt.id,bE[0]||null,bE[1]||null];if(rrE){const wasA=M.score.me>M.score.cpu;M.score.me++;if(!wasA&&M.score.me>M.score.cpu&&M.starter)M._leadPid=M.starter.id;if(M.lines)M.lines.me[M.inning-1]=(M.lines.me[M.inning-1]||0)+1;}} // sim の失策：打者は生き、全走者1つ進塁（手動の ERR と同じ扱い）
    else if(outcome==='K'||outcome==='OUT')recPA(bt.id,r=>{r.ab++;});
    else applyOutcomeSim('me',outcome);
    if(outcome==='K'||outcome==='OUT'){/* outs already? applyOutcomeSim handles hits only */}
  }else{
    if(outcome==='ERR'){recCpuPA(btX.id,r=>{r.ab++;});const bE=M.bases;const rrE=bE[2]?1:0;const errRidS=bE[2];M.bases=[btX.id!=null?btX.id:true,bE[0]||null,bE[1]||null];if(rrE){inheritedRunnerOut(errRidS);M.teamEr=(M.teamEr||0)+1;const wasC=M.score.cpu>M.score.me;M.score.cpu++;if(!wasC&&M.score.cpu>M.score.me&&M.starter)M._cpuLeadPid=M.starter.id;if(M.lines)M.lines.cpu[M.inning-1]=(M.lines.cpu[M.inning-1]||0)+1;}} // sim の失策（相手打者側）：自責にはしない（手動の ERR と同じく失策の得点は非自責）
    else if(outcome==='K'){M.pit.k++;M.teamK++;}
    if(outcome==='K'||outcome==='OUT'){M.outs++;recCpuPA(btX.id,r=>{r.ab++;});} // シミュでも相手打者の打数を記録する（手動経路は記録していたのに、シミュ経路だけ当日成績の打数が増えず「今日：0打数」と出ていた）
    else if(outcome!=='ERR')applyOutcomeSim('cpu',outcome);
  }
  if(side==='me'&&(outcome==='K'||outcome==='OUT'))M.outs++;
  if(side!=='me'&&outcome==='K')feverAdd(14); /* IMP45: シミュの奪三振も熱狂ゲージへ */
  let sacDone=false;
  if(outcome==='OUT'&&M.bases[2]&&outsB<=1&&Math.random()<0.35){ // シミュでも犠牲フライを起こす（手動の outPlayExtras と条件を揃える：2アウト未満・三塁走者・深いフライ相当の確率。従来は sim にだけ犠飛がなく、三塁走者の得点経路が手動と食い違っていた）
    sacDone=true;const simSacRid=M.bases[2];M.bases[2]=null; // 生還するのは三塁走者（自責のID配分用）
    if(side==='me'){const bt2=curMyBatter();const wasA=M.score.me>M.score.cpu;M.score.me++;if(!wasA&&M.score.me>M.score.cpu&&M.starter)M._leadPid=M.starter.id;recPA(bt2.id,r=>{r.ab=Math.max(0,(r.ab||0)-1);r.rbi++;});const gsS=M.gameStats[bt2.id]=M.gameStats[bt2.id]||{h:0,hr:0,rbi:0,k:0};gsS.rbi++;}
    else{const wasC=M.score.cpu>M.score.me;M.score.cpu++;if(!wasC&&M.score.cpu>M.score.me&&M.starter)M._cpuLeadPid=M.starter.id;recCpuPA(btX.id,r=>{r.ab=Math.max(0,(r.ab||0)-1);});chargeCpuEr(1,simSacRid!=null?[simSacRid]:null);M.teamEr=(M.teamEr||0)+1;}
    if(M.lines){const arrS=side==='me'?M.lines.me:M.lines.cpu;arrS[M.inning-1]=(arrS[M.inning-1]||0)+1;}
  }
  if(!sacDone&&outcome==='OUT'&&M.bases[0]&&M.outs<=2&&Math.random()<0.4){const dpRid=M.bases[0];M.outs++;M.bases[0]=null;inheritedRunnerOut(dpRid);} // シミュでも併殺が起きる（E2）※打者アウト加算後のM.outs<=2＝プレー前1アウト以下。併殺で消えた走者が継投の残し走者なら自責枠からも外す
  if(side==='me')M.li++;else M.ci++;
}
function applyOutcomeSim(side,outcome){ // applyOutcomeは打者index前提なので、indexを進める前に呼ぶ専用
  const runsBefore=side==='me'?M.score.me:M.score.cpu;
  applyOutcome(side,outcome);
  return (side==='me'?M.score.me:M.score.cpu)-runsBefore;
}
function simHalf(){
  if(!M||M.finished)return;
  if(M.busy){toast('投球中はシミュできない');return;}
  meterActive=false;
  M.pitchToken=(M.pitchToken||0)+1;
  tweens.length=0;clearFxSprites();M.ballLive=false;if(ballMesh)ballMesh.visible=false;hidePitchUI();
  const targetHalf=M.half,targetInn=M.inning;let guard=0;
  if(M.inning>M.maxInn&&M._tbKey!==(M.inning+'-'+M.half)&&M.bases.every(b=>!b)){M.bases=[null,true,null];M._tbKey=M.inning+'-'+M.half;updateRunners3D();} // シミュでも延長タイブレークの二塁走者を置く（E8）
  while(!M.finished&&M.half===targetHalf&&M.inning===targetInn&&guard++<60){
    M.balls=0;M.strikes=0;simOutcomePA(M.half==='top'?'cpu':'me');
    if(M.outs>=3){if(checkGameEnd())break; // 終了判定は half を切り替える前に行う（手動経路 paEnd と順序を揃える。切替後だと最終回表の終了が「裏でリード＝サヨナラ」条件に誤ヒットし、裏をプレーしていないのにサヨナラバナーが出た）
      M.outs=0;M.bases=[null,null,null];
      if(M.half==='top'){M.pit.outs+=3-(M._pitCounted||0);M._pitCounted=0;M._inheritedLeft=0;M._inheritedIds=[];M.half='bottom';}else{M.half='top';M.inning++;}
      break;}
    if(checkGameEnd())break;
  }
  updateRunners3D();buildStadium();updateSB();
  if(!M.finished&&M.half===targetHalf&&M.inning===targetInn)say('実況：長い回でまだ決着がついていないので、通常プレーで続ける。スコア '+M.score.cpu+' - '+M.score.me);else say('実況：シミュレーションで回が進んだ。スコア '+M.score.cpu+' - '+M.score.me); // IMP41-20: ガード超過で回が進んでいない時は進んだと誤認させない（simGame の文言と揃えた）
  if(checkGameEnd())return; // 3アウトでハーフが切り替わった直後はループ内の打席単位チェックを通らないため、ここでも終了判定する（従来は最終回表をシミュで終えても裏の攻撃が余分に1打席始まっていた）
  if(!M.finished){M.busy=false;later(nextPA,500);}
}
function simGame(){
  if(!M||M.finished)return;
  if(M.busy||M.ballLive||meterActive){toast('投球中はシミュできない');return;} // simHalf と同じガードを付ける（従来は simGame だけ無防備で、ボール飛翔中・メーター計測中でも演出を全消ししてシミュへ突入していた）
  meterActive=false;
  M.pitchToken=(M.pitchToken||0)+1;M.busy=false;
  tweens.length=0;clearFxSprites();M.ballLive=false;if(ballMesh)ballMesh.visible=false;hidePitchUI();
  let guard=0;
  while(!M.finished&&guard++<400){
    M.balls=0;M.strikes=0;
    const tbK=M.inning+'-'+M.half;if(M.inning>M.maxInn&&M._tbKey!==tbK){M._tbKey=tbK;if(M.bases.every(b=>!b))M.bases=[null,true,null];} // 試合まるごとシミュでも延長タイブレークの二塁走者を各回表裏に置く（従来は手動と simHalf だけで、simGame の延長は無死無走者から始まっていた）
    simOutcomePA(M.half==='top'?'cpu':'me');
    if(M.outs>=3){if(checkGameEnd())break; // simHalf と同じく、終了判定は half 切替前に行う（最終回表をシミュで終えた時のサヨナラ誤表示防止）
      M.outs=0;M.bases=[null,null,null];
      if(M.half==='top'){M.pit.outs+=3-(M._pitCounted||0);M._pitCounted=0;M._inheritedLeft=0;M._inheritedIds=[];M.half='bottom';}else{M.half='top';M.inning++;}}
    if(checkGameEnd())break;
  }
  if(!M.finished){ // CS/JSのタイブレークは同点のまま終わらないため、ガード(400打席)を超える長期戦では未終了のまま画面が止まっていた。通常プレーへ戻して続行する
    updateRunners3D();buildStadium();updateSB();say('実況：決着がつかない長期戦！ ここからは通常プレーで決着をつけよう。スコア '+M.score.cpu+' - '+M.score.me);
    M.busy=false;later(nextPA,500);}
}

/* --- 試合終了・シーズン進行 --- */
function finishMatch(){
  if(!M||M.finished)return;M.finished=true;delete S.matchLive; // IMP40-3: 正常終了した試合はフラグを消すtouch();meterActive=false;slowmo=1;stopCrowd();hidePitchUI(); // slowmo もここで戻す（サヨナラ場面の 0.5 が飛翔中の棄権で復帰経路＝finishHit を通らず、次の試合の最初の打球まで全演出が半速になっていた）
  $('bat-controls').classList.add('hidden');$('pitch-controls').classList.add('hidden');
  const win=!M._forfeited&&M.score.me>M.score.cpu, draw=!M._forfeited&&M.score.me===M.score.cpu; // 棄権はスコアに関係なく敗戦
  const paDone=Object.keys(M.pa||{}).length+Object.keys(M.cpuPa||{}).length;const noReward=!!M._forfeited&&paDone===0; // IMP39-9: 1打席も完了していない棄権は報酬・経験値・TP・ミッションを付けない（開始→即棄権の繰り返しで育成と稼ぎが進む抜け道。敗戦記録だけは付ける）
  if(win)S._fireworks=true;
  const innPlayed=Math.max(1,M.inning); // 報酬のイニング分は予定回数でなく実際に消化した回で数える（延長は増え、サヨナラ短縮はその回まで）
  S.career.hits+=M.teamHits;S.career.hr+=M.teamHr;S.career.ks+=M.teamK; // 通算は試合終了時に一括反映（A6）
  // 選手スタッツ反映
  Object.keys(M.pa).forEach(id=>{const p=S.players.find(x=>x.id==id);if(!p)return;const r=M.pa[id];p.ss.ab+=r.ab;p.ss.h+=r.h;p.ss.hr+=r.hr;p.ss.rbi+=r.rbi;});
  Object.keys(M.steals||{}).forEach(id=>{const p=S.players.find(x=>x.id==id);if(!p)return;const r=M.steals[id];p.ss.sb=(p.ss.sb||0)+(r.sb||0);if(r.sbf)p.ss.sbf=(p.ss.sbf||0)+r.sbf;}); // 盗塁・盗塁死も試合終了時に一括反映（打撃成績と同じタイミングに統一）
  // 出場試合数の記録（N2：従来は記録自体がなかった）
  {const played=new Set(M.lineup.map(p=>p.id));Object.keys(M.pa).forEach(id=>played.add(+id));if(M.starter)played.add(M.starter.id);(M._expPitchers||[]).forEach(r=>played.add(r.id));
   played.forEach(id=>{const p=S.players.find(x=>x.id===id);if(p)p.ss.g=(p.ss.g||0)+1;});
   {const pitIds=new Set();if(M.starter)pitIds.add(M.starter.id);(M._expPitchers||[]).forEach(r=>pitIds.add(r.id));pitIds.forEach(id=>{const p=S.players.find(x=>x.id===id);if(p)p.ss.pg=(p.ss.pg||0)+1;});}} // IMP41-11: 登板専用カウンタ（先発＋降板投手だけ）。二刀流が打者出場しただけの試合は登板に数えない
  if(M.half==='top')M.pit.outs+=Math.max(0,M.outs-(M._pitCounted||0)); // 終了時点の未精算アウトだけを投手記録へ（継投で精算済みの分は二重に数えない）
  (M._relievedStats||[]).forEach(r=>{const p=S.players.find(x=>x.id===r.id);if(p){p.ss.ip+=r.ip;p.ss.k+=r.k;p.ss.er+=r.er+(((M._inheritedEr||{})[r.id])||0);}}); // 継投で降板した投手の精算分はここで一括反映する（flushPitcherStats は即時確定しない）。継承走者の自責（chargeCpuEr が試合内カウンタに貯めた分）もここで合算する
  Object.keys(M._inheritedEr||{}).forEach(pid=>{if(!(M._relievedStats||[]).some(r=>r.id==pid)){const p=S.players.find(x=>x.id==pid);if(p)p.ss.er+=M._inheritedEr[pid];}}); // 精算リストに無い投手への継承自責が残っていた場合の取りこぼし防止（通常は上の合算で処理される）
  const st=M.starter;if(st){st.ss.ip+=M.pit.outs;st.ss.k+=M.pit.k;st.ss.er+=M.pit.er;
    // 勝ち星は「最後にリードを奪った時点で投げていた投手」へ（E24：従来は最終投手に付いていた）。敗戦・セーブも記録する
    if(win){const wp=(M._leadPid&&S.players.find(x=>x.id===M._leadPid))||st;wp.ss.w=(wp.ss.w||0)+1;
      if(st!==wp&&(M.score.me-M.score.cpu)<=3&&(M._usedPitchers||[]).length)st.ss.sv=(st.ss.sv||0)+1;}
    else if(!draw){const lp=(M._cpuLeadPid&&S.players.find(x=>x.id===M._cpuLeadPid))||st;lp.ss.l=(lp.ss.l||0)+1;}} // 敗戦は最終投手でなく決勝点を奪われた投手へ（勝ち星の _leadPid と対称に）
  // ※ ss.ip は投球アウト数で保持し、表示時に回へ換算する簡易表記
  // 経験値とレベル
  let lvUps=[];
  const gainExp=(p,amt)=>{if(noReward||!p||p.temp)return; /* IMP42-8: 助っ人（temp・使い捨て）には経験値を付けない（従来は Lvアップが結果モーダルに表示されるノイズになっていた） */ p.exp+=amt; /* IMP39-9 */while(p.exp>=p.lv*30){p.exp-=p.lv*30;p.lv++;const keys=growKeys(p);const k=pick(keys);const b4=p[k];p[k]=clamp(p[k]+ri(2,4),20,99);const d=p[k]-b4;lvUps.push(esc(p.name)+'がLv'+p.lv+'に！（'+STAT_JP[k]+(d>0?'+'+d+'アップ':'は限界まで成長済み')+'）');}}; // IMP39-13: 能力99で+0の時も「アップ」と出ていたため、実増分で表示する // Lvアップ表示は結果モーダル（innerHTML）へ入るため選手名を esc しておく
  const batExpMap={};M.lineup.forEach(p=>{const r=M.pa[p.id];const amtB=10+(r?r.h*8+r.hr*14:0);batExpMap[p.id]=amtB;gainExp(p,amtB);}); // 打撃分の付与量を控える（二刀流の投手分との二重取得を差分で抑えるため）
  // 交代で退いた選手にも経験値を（E6：従来は終了時点のラインナップと最終投手だけが対象で、代打で退いた打者・降板した先発はゼロだった）
  Object.keys(M.pa).forEach(id=>{const p=S.players.find(x=>x.id==id);if(p&&!M.lineup.includes(p)){const r=M.pa[id];gainExp(p,6+(r?r.h*8+r.hr*14:0));}});
  (M._expPitchers||[]).forEach(rec=>{const p=S.players.find(x=>x.id===rec.id);if(p&&p!==st){const amtP=5+rec.k*3+rec.outs;gainExp(p,batExpMap[p.id]!=null?Math.max(0,amtP-batExpMap[p.id]):amtP);}}); // 降板投手も同様に、打線で付与済みなら差分だけ
  {const pitAmt=8+M.pit.k*3+M.pit.outs;gainExp(st,batExpMap[st.id]!=null?Math.max(0,pitAmt-batExpMap[st.id]):pitAmt);} // 二刀流先発が打線にもいる場合は投手分を打撃分との差分だけ足す（form 変動側の重複除去と方針を揃える）
  st.lastPitGame=S.gameNo;(M._expPitchers||[]).forEach(rec=>{const p=S.players.find(x=>x.id===rec.id);if(p)p.lastPitGame=S.gameNo;}); // 登板間隔の記録（E16）
  // 報酬（MVPボーナス+50も「獲得コイン」に合算し、表示と実額を一致させる）
  const mvpBat=Object.keys(M.pa).reduce((a,id)=>{const p=S.players.find(x=>x.id==id);if(!p)return a;const r=M.pa[id];const v=r.h*2+r.hr*5+r.rbi;return v>(a.v||-1)?{p,v}:a;},{}); // MVP候補は打席に立った全員（従来は終了時点のラインナップだけで、代打・代走で退いた選手の活躍が対象外だった）
  // 投手もMVP候補に（E23：完封・大量奪三振の投手が報われるように）。スコア＝投球アウト数＋奪三振×2−自責×3
  const pitScore=M.pit.outs+M.pit.k*2-M.pit.er*3+(M._expPitchers||[]).reduce((s,r)=>s+r.outs+r.k*2-(r.er||0)*3,0)-Object.values(M._inheritedEr||{}).reduce((s,v)=>s+v,0)*3;
  // 投手MVPは合算スコアでなく投手ごとの個別スコアで選ぶ（好投した先発が最終投手に名義を奪われないように。継承自責はその投手の分だけ差し引く）
  const pitCands=[];if(st&&!st.temp)pitCands.push({p:st,v:M.pit.outs+M.pit.k*2-M.pit.er*3}); /* IMP43-8: 助っ人（temp）先発は投手MVP候補に入れない（IMP42-8 の経験値・調子除外と揃える。在籍しない選手に MVP表示と+50コインが付いていた） */
  (M._expPitchers||[]).forEach(r=>{const pp=S.players.find(x=>x.id===r.id);if(pp&&pp!==st)pitCands.push({p:pp,v:r.outs+r.k*2-((r.er||0)+(((M._inheritedEr||{})[r.id])||0))*3});});
  const bestPit=pitCands.reduce((a,c)=>c.v>(a.v||-1e9)?c:a,{}); // M.pit.outs は冒頭で未精算分まで加算済み（従来は現回のアウトを二重に数えていた）。降板投手の自責も現投手と同じく1点=-3で差し引く。継承走者の自責（_expPitchers の控えには含まれない）も同じく差し引く
  const pitMvpOk=(M.teamEr||0)<=3||pitScore>=18; // 大量失点した投手はMVPにしない（0-7完封負けで7失点の投手がMVP+50コインになる不自然さの解消。快投なら失点が多くても対象）
  const mvp=(pitMvpOk&&bestPit.p&&(bestPit.v||0)>(mvpBat.v||0))?{p:bestPit.p,v:bestPit.v,pitcher:true}:mvpBat;
  const gate=Math.round(S.fans*0.004)+S.stadiumLv*6; // 観客収入（チケット）：球場パネルの説明どおり、ファンと球場Lvが試合報酬にも効く（C10）
  const phaseMul=M.phase==='js'?2:M.phase==='cs'?1.5:1; // 短期決戦の重み（E25）
  const oppMul=1+Math.max(0,(M.opp.str||60)-60)*0.01; // 格上相手ほど旨い（E25）
  const feverBonus=noReward?0:(M.feverCoins||0); /* IMP45 */
  const challengeDone=!noReward&&!!M.challenge&&challengeProgress()>=M.challenge.target;
  const challengeBonus=challengeDone?M.challenge.reward:0;
  const coinGain=noReward?0:Math.round(((win?220:draw?110:60)+M.teamHits*12+M.teamHr*60+M.teamK*8+innPlayed*8+M.score.me*15)*phaseMul*oppMul)+((mvp.p&&mvp.v>0)?50:0)+gate+feverBonus+challengeBonus; // IMP39-9
  const tpGain=noReward?0:Math.round((win?6:3)*phaseMul); // IMP39-9
  addCoins(coinGain);addTp(tpGain); // IMP40-17: 直書きを共通経路へ寄せる // IMP39-11: TP 加算も共通経路へ // IMP38-8: 試合報酬の加算でも上限クランプする（load の上限と揃え、実行中の Infinity 化を防ぐ）
  settleIdle();const fanDelta=(win?ri(60,140):draw?10:-ri(10,40))+M.teamHr*15; // IMP40-7: ファン変動の前に現レートで確定させる // 観客動員の増減（結果モーダル表示用に差分を保持）
  S.fans=Math.max(300,Math.min(999999,S.fans+fanDelta)); // IMP39-11: ファン数にも上限を付ける（従来は下限だけだった） // IMP42-2: 上限は load と同じ 999,999 へ揃える
  // 連勝・連敗ストリークの記録（N3）
  if(win)S.streak=(S.streak&&S.streak.t==='W')?{t:'W',n:S.streak.n+1}:{t:'W',n:1};
  else if(draw)S.streak=null;
  else S.streak=(S.streak&&S.streak.t==='L')?{t:'L',n:S.streak.n+1}:{t:'L',n:1};
  Ads.noteMatchEnd(); /* IMP44: 広告の頻度制御用に完了試合数を数える */ S.career.games++;if(win)S.career.wins++;else if(draw)S.career.draws++;else S.career.losses++;
  if(!noReward){missionAdd('play',1);if(win)missionAdd('win',1);missionAdd('hit',M.teamHits);missionAdd('hr',M.teamHr);missionAdd('k',M.teamK);if(M.score.me>=3)missionAdd('run',1);} // IMP39-9
  if(win){sfx('fanfare');vib('0,60,40,60,40,120');}else sfx('out');
  try{if(window.NativeApp)NativeApp.keepAwake(false);}catch(e){}
  popupN('+'+fmt(coinGain)+' コイン','#ffd94d'); // IMP40-15
  // 調子（フォーム）の変動（二刀流の先発は打線と投手の両方に同じ選手が入るため、idで重複を除いて1回だけ変動させる。従来は二重に振れて変動幅が倍になっていた）
  {const seenF=new Set();M.lineup.concat(st?[st]:[]).forEach(pl=>{if(!pl||pl.temp||seenF.has(pl.id))return;seenF.add(pl.id);pl.form=clamp((pl.form||0)+ri(-1,1),-2,2);});} // IMP42-8: 調子変動も助っ人を除外する（故障抽選の temp 除外と揃える）
  // 故障者の回復と新たな故障
  S.players.forEach(pl=>{if(pl.inj>0){pl.inj--;if(pl.inj===0)S.news.unshift('🏃 '+pl.name+' が故障から復帰！');}}); // 復帰も知らせる（N57）
  if(Math.random()<0.05){const cand=M.lineup.filter(pl=>!(pl.inj>0)&&!pl.temp);if(cand.length){const ip=pick(cand);ip.inj=ri(1,3);S.news.unshift('🩹 '+ip.name+' が故障で '+ip.inj+'試合離脱…');toast('🩹 '+ip.name+' が故障…');}} // 故障候補から助っ人（一時選手）を外す（在籍しない選手の故障がニュースになっていた）
  if(Math.random()<0.03){const pcand=[M.starter].concat((M._usedPitchers||[]).map(id=>S.players.find(x=>x.id===id))).filter(pl=>pl&&!(pl.inj>0)&&!pl.temp);if(pcand.length){const ip2=pick(pcand);ip2.inj=ri(1,2);S.news.unshift('🩹 投手 '+ip2.name+' が登板後に違和感で '+ip2.inj+'試合離脱…');toast('🩹 投手 '+ip2.name+' が故障…');}} // 投手にも登板後の故障リスク（D6：打者だけ故障する非対称の解消）
  // マイルストーン（通算記録の節目）
  [['本塁打',S.career.hr-M.teamHr,S.career.hr],['安打',S.career.hits-M.teamHits,S.career.hits],['奪三振',S.career.ks-M.teamK,S.career.ks]].forEach(([nm,prev,now])=>{
    [50,100,200,300,500,1000].forEach(th=>{if(prev<th&&now>=th){addCoins(200); /* IMP39-11 */toast('🎊 チーム通算'+th+nm+'到達！ +200コイン');S.news.unshift('🎊 通算'+th+nm+'到達！');}});});
  // ライバル撃破ボーナス
  let rivalNote='';
  if(S.rival&&(M._oppStarterName||(M.opp.pitcher&&M.opp.pitcher.name))===S.rival&&win){addCoins(100); /* IMP39-11 */rivalNote='<br>🔥 宿敵 '+esc(S.rival)+' を撃破！ ボーナス+100';} // 宿敵判定は「相手先発」で行う（開始モーダルの約束どおり。従来は終了時点の投手で判定し、相手が継投すると先発の宿敵を攻略して勝ってもボーナスが消えた）
  // 本塁打王レース（シーズン中）：レースが未生成なら初戦の終了時点で作ってから進める（従来はシーズン画面を開くまで本数が一切増えなかった）
  if(M.phase==='season'){ensureHrRace();S.hrRace.forEach(r=>{if(Math.random()<0.55)r.hr+=ri(0,2);});}
  // シーズン戦なら順位表へ
  let seasonNote='';
  if(M.phase==='season'){
    const me=S.standings[0];
    const rankBefore=myRank(); // 順位変動の記録（N44）：結果を反映する前の並びを控える
    const orderBefore=S.standings.map((t,i)=>({t,i,rate:t.w+t.l?t.w/(t.w+t.l):0})).sort((a,b)=>b.rate-a.rate||b.w-a.w).map(x=>x.t.name);
    if(win){me.w++;S.standings[1+((S.gameNo-1)%CPU_TEAMS.length)].l++;}else if(draw){me.d++;S.standings[1+((S.gameNo-1)%CPU_TEAMS.length)].d++;}else{me.l++;S.standings[1+((S.gameNo-1)%CPU_TEAMS.length)].w++;}
    simOtherGames(1+((S.gameNo-1)%CPU_TEAMS.length));
    S.gameNo++;
    const rankAfter=myRank();
    S.prevRankSnap=orderBefore;
    seasonNote='<br>シーズン成績：'+me.w+'勝'+me.l+'敗'+me.d+'分（現在'+rankAfter+'位'+(rankAfter<rankBefore?' ↑'+(rankBefore-rankAfter):rankAfter>rankBefore?' ↓'+(rankAfter-rankBefore):'')+'）';
  }
  const achGot1=checkAch()||[];save();
  const perf=Object.keys(M.gameStats).map(id=>({p:S.players.find(x=>x.id==+id),g:M.gameStats[id]})).filter(x=>x.p&&x.g&&(x.g.h>0||x.g.rbi>0)).sort((a,b)=>(b.g.h*2+b.g.hr*5+b.g.rbi)-(a.g.h*2+a.g.hr*5+a.g.rbi)).slice(0,3); // 「今日の打撃」も交代で退いた選手を含める（MVPと同じ理由）
  const perfHtml=perf.length?'<br>📊 今日の打撃：'+perf.map(x=>esc(x.p.name)+' '+x.g.h+'安打'+(x.g.hr?'・'+x.g.hr+'本塁打':'')+'・'+x.g.rbi+'打点').join(' ／ '):''; // 結果モーダルの選手名も esc する（記録パネルと揃える）
  const perfPitch='<br>⚾ 投手陣：奪三振'+M.teamK+' / 失点'+(M.teamEr||0)+((M.relieved||0)?'（継投'+M.relieved+'回）':'');
  const cpuBest=Object.keys(M.cpuPa||{}).map(id=>({b:(M.opp&&M.opp.batters||[]).find(x=>x.id===id),r:M.cpuPa[id]})).filter(x=>x.b&&x.r&&x.r.h>0).sort((a,b)=>(b.r.h*2+(b.r.hr||0)*5)-(a.r.h*2+(a.r.hr||0)*5))[0]; // 相手側の活躍打者も結果に出す（従来は自軍の打撃・投手だけが並び、相手は安打総数しか分からなかった）
  const perfCpu=cpuBest?'<br>💥 相手の活躍：'+esc(cpuBest.b.name)+' '+cpuBest.r.h+'安打'+(cpuBest.r.hr?'・'+cpuBest.r.hr+'本塁打':''):'';
  let nextNote='';
  if(M.phase==='season'&&S.gameNo>24)nextNote=seasonEndProcess();
  else if(M.phase==='cs'){if(win){S.phase='js';nextNote='<br>🏆 クライマックス突破！ 次は日本シリーズ！';}else nextNote=offseasonStart();}
  else if(M.phase==='js'){if(win){S.career.japan++;S.champYear.push(S.year);nextNote='<br>👑👑 日本一！！ 球団史に刻まれた！';}else nextNote='<br>日本シリーズ敗退…あと一歩だった。';nextNote+=offseasonStart();}
  const achGot2=checkAch()||[];save(); // リーグ優勝・日本一・年数到達の加算は上のフェーズ遷移で起きるため、実績判定を加算後にも回す（従来は前の checkAch だけが効き、達成報酬と通知が次の試合終了後まで遅れていた）。順序も checkAch→save にし、付与した報酬が未保存で残らないようにする
  const lsCols=Math.max(M.maxInn,M.inning,M.lines.me.length,M.lines.cpu.length); // 回別ラインスコア（結果モーダル用）。延長戦では消化した回まで列を出す（従来は得点した回までの長さで決まり、無得点の延長回が列ごと消えていた）
  const playedCpu=M.inning,playedMe=M.half==='bottom'?M.inning:M.inning-1; // 消化した回は無得点でも「0」（未消化の回だけ「·」）
  const lsHtml='<span class="small">'+esc(M.opp.short)+'：'+Array.from({length:lsCols},(_,i)=>M.lines.cpu[i]==null?(i<playedCpu?0:'·'):M.lines.cpu[i]).join(' ')+' ＝ '+M.score.cpu+'<br>あなた：'+Array.from({length:lsCols},(_,i)=>M.lines.me[i]==null?(i<playedMe?0:'·'):M.lines.me[i]).join(' ')+' ＝ '+M.score.me+'</span><br>';
  modal(win?'🎉 勝利！':draw?'△ 引き分け':'● 敗戦…',
   '<div class="center"><b style="font-size:22px">'+esc(M.opp.short)+' '+M.score.cpu+' - '+M.score.me+' あなた</b><br>'+lsHtml+
   ((M.highlights&&M.highlights.length)?'<span class="small">🌟 ハイライト：'+M.highlights.slice(0,3).map(x=>esc(x.indexOf('⭐ ')===0?x:((M.opp&&M.opp.short)||'相手')+'：'+x)).join(' ／ ') /* IMP39-23 */+'</span><br>':'')+ // IMP38-16: 結果モーダルに本塁打のハイライトも出す（従来は集計数字だけで試合の山場が残らなかった）
   'ヒット'+M.teamHits+'本 / 本塁打'+M.teamHr+'本 / 奪三振'+M.teamK+' / 相手安打'+(M.cpuHits||0)+'本<br>'+
   ((mvp.p&&mvp.v>0)?'🏅 MVP：'+esc(mvp.p.name)+(mvp.pitcher?'（投手）':'')+'（+50コイン）<br>':'')+((phaseMul>1||oppMul>1)?'<span class="small">報酬倍率：'+(phaseMul>1?('短期決戦 ×'+phaseMul+' '):'')+(oppMul>1?('格上ボーナス ×'+oppMul.toFixed(2)):'')+'</span><br>':'')+((feverBonus||M.challenge)?'<span class="small">'+(feverBonus?'🎰 熱狂抽選 +'+feverBonus+'コイン（'+(M.feverDraws||0)+'回） ':'')+(M.challenge?'🎯 チャレンジ '+esc(M.challenge.label)+' '+Math.min(challengeProgress(),M.challenge.target)+'/'+M.challenge.target+(challengeDone?' 達成 +'+challengeBonus+'コイン':' 未達成'):'')+'</span><br>':'') /* IMP45 */ +perfHtml+perfPitch+perfCpu+'<br><button class="btn mini" onclick="showLastLog()">📜 実況ログを見る</button> <button class="btn mini" onclick="shareResult()">📤 結果を共有</button> <button class="btn gold mini" onclick="window._skipPostAd=true;closeModal();setTimeout(()=>{if(S.phase===\'draft\')openDraft();else startMatch();},60)">⚾ 次の試合へ</button><br>'+
   (noReward?'⚠ 1打席も完了していない棄権のため、報酬・経験値・TP・ミッションは付かない（敗戦記録のみ）<br>':'')+'獲得：🪙 '+fmt(coinGain)+'コイン（🎟 観客収入 +'+fmt(gate)+' 含む） / 💪 '+fmt(tpGain)+'TP<br>👥 観客動員 '+(fanDelta>=0?'+':'')+fmt(fanDelta)+'人（現在 '+fmt(S.fans)+'人）<br>次の試合：<b>'+esc(nextMatchLabel())+'</b>'+seasonNote+(S.streak&&S.streak.n>=2?'<br>'+(S.streak.t==='W'?'🔥 '+S.streak.n+'連勝中！ 波に乗っている':'❄ '+S.streak.n+'連敗中…次で止めよう'):'')+nextNote+rivalNote+
   (lvUps.length?'<br>⬆️ '+lvUps.join('<br>⬆️ '):'')+(()=>{const ag=(achGot1||[]).concat(achGot2||[]);return ag.length?'<br>🏅 実績達成！ '+ag.map(a=>'「'+esc(a.label)+'」 +'+a.reward+'コイン').join(' ／ '):'';})()+'</div>', // IMP36-4: 実績トーストは結果モーダルの裏に隠れるため、達成と報酬をモーダル本文にも出す
   ()=>{showHome();Ads.maybePostMatch(); /* IMP44: ホームへ戻った直後だけ、条件を満たせば広告インタースティシャル */ });
  S.news.unshift(M.label+'：'+M.score.cpu+'-'+M.score.me+'で'+(win?'勝利':draw?'引分':'敗戦')+'。'+(M.teamHr?' 本塁打'+M.teamHr+'本の花火！':''));touch(); // 結果ニュースは最後の save の後に積まれるため、dirty を立て直して自動セーブに拾わせる（従来は保存されないまま終了するとニュースだけ巻き戻った）
  refreshHUD();
}
function showLastLog(){modal('📜 実況ログ（前試合）','<div class="small" style="text-align:left;max-height:52vh;overflow:auto">'+(cmtLog.length?cmtLog.map(x=>esc(x)).join('<br>'):'（実況ログがない）')+'</div>',null,'閉じる');} // IMP41-19: 試合後も前試合の実況を読み返せるようにする（従来は試合中だけ・次試合で消えていた）
function simOtherGames(oppIdx){
  // 自軍とその対戦相手を除いた4チームで2試合（全チームが1節1試合で揃う）
  const idxs=[1,2,3,4,5].filter(i=>i!==oppIdx).sort(()=>Math.random()-0.5);
  for(let g=0;g<2;g++){
    const a=S.standings[idxs[g*2]],b=S.standings[idxs[g*2+1]];if(!a||!b)continue;
    const r=Math.random();if(r<0.46){a.w++;b.l++;}else if(r<0.92){b.w++;a.l++;}else{a.d++;b.d++;}
  }
}
function seasonEndProcess(){
  const rank=myRank();let note='<br><b>🏁 シーズン終了：'+rank+'位</b>';
  if(rank===1){S.career.titles++;note+='<br>🏆 リーグ優勝！！';}
  if(rank<=3){S.phase='cs';note+='<br>クライマックス進出！ 一発勝負で日本シリーズを狙え。';save();return note;}
  note+=offseasonStart();return note;
}
function offseasonStart(){
  // 年越し処理：加齢・成長・衰え・引退・殿堂
  settleIdle(); // IMP41-5: 引退で SSR/LEGEND が減る前に旧レートで放置分を確定する
  let notes=[];
  S.players.forEach(p=>{
    p.age++;
    if(p.age<=26){const keys=growKeys(p);const k=pick(keys);p[k]=clamp(p[k]+ri(0,p.potential==='S'?4:3),20,99);}
    else if(p.age>=33){const keys=growKeys(p);const k=pick(keys);p[k]=clamp(p[k]-ri(1,4),20,99);}
    // 通算成績へ今季分を積算してからリセットする（D2）
    if(!p.career)p.career={ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,l:0,sv:0,g:0,pg:0,seasons:0};
    ['ab','h','hr','rbi','sb','sbf','ip','k','er','w','l','sv','g','pg'].forEach(k=>{p.career[k]=(p.career[k]||0)+(p.ss[k]||0);});p.career.seasons++; // IMP41-11: 登板数 pg も通算へ積算する // 敗戦・セーブ・出場試合数も通算へ残す（従来は年越しで消えていた）。盗塁死（sbf）も今季→通算へ積算する（従来は生成時・年越しリセットの両方で欠落し、通算に残らなかった）
    p.ss={ab:0,h:0,hr:0,rbi:0,sb:0,sbf:0,ip:0,k:0,er:0,w:0,g:0,l:0,sv:0,pg:0};
  });
  const retiring=S.players.filter(p=>p.hero!==true&&p.age>=36&&Math.random()<(p.age-35)*0.22); // 主人公は引退抽選からも外す（放出・トレードでは対象外なのに、年越しだけ分身が消える不整合の解消）
  retiring.forEach(p=>{
    S.players=S.players.filter(x=>x!==p);
    const c=p.career||{hr:0,k:0,w:0};
    const hofIn=overall(p)>=72||p.lv>=7;
    // 写真は殿堂入りの場合だけ名前キーへ移す。殿堂入りしない引退選手の写真は id キー・名前キーとも消す（従来は無条件に名前キーへ移していたため、誰も表示しない写真が容量上限を圧迫し続け、同名の殿堂選手が後から出ると photoOf の名前キーフォールバックで混ざり得た）
    if(S.photos){if(hofIn&&S.photos['id'+p.id])S.photos[p.name]=S.photos['id'+p.id];delete S.photos['id'+p.id];if(!hofIn)delete S.photos[p.name];}
    if(hofIn){S.hof.push({name:p.name,year:S.year,note:'総合'+overall(p)+' / Lv'+p.lv+'で引退 / 通算'+(p.kind==='P'?c.w+'勝・'+c.k+'奪三振'+(c.sv?'・'+c.sv+'セーブ':''):c.hr+'本塁打・'+c.rbi+'打点')});notes.push('👑 '+p.name+'が引退し殿堂入り！');}
    else notes.push(p.name+'が引退。お疲れさま。');
  });
  while(S.players.filter(p=>p.kind==='B').length<10){const r=genPlayer('B',Math.random()<0.3?'R':'N',0);S.players.push(r);notes.push('育成選手 '+r.name+' が入団。');}
  while(S.players.filter(p=>p.kind==='P').length<4){const r=genPlayer('P','N',0);S.players.push(r);notes.push('育成投手 '+r.name+' が入団。');}
  S.rival=pick(RIVAL_CANDS); // IMP42-5: 到達可能な候補から選ぶ
  S.players.forEach(p=>{delete p.lastPitGame;p.inj=0;p.form=0;});S.streak=null;delete S.prevRankSnap; // IMP40-8: 調子・連勝記録・前節スナップショットも年越しでリセットする（故障と登板間隔だけリセットされ、絶不調と連勝が開幕へ持ち越される非対称だった） // IMP39-10: 故障も年越しで全快にする（lastPitGame だけ年跨ぎリセットされ、最終戦の故障が開幕へ持ち越される非対称だった） // 登板間隔の記録は年ごとに消す（残すと新シーズンは gameNo が1に戻り、restGap が負になって先発が「休養不足」扱い＋「中-24日」表示になっていた）
  S.hrRace=null; // 本塁打王レースはシーズンごとに作り直す（前年の本数が翌年の開幕に残らないように）
  S.draftList=null; // ドラフト候補も年ごとに作り直す
  const young=S.players.filter(pl=>pl.age<=23&&pl.potential!=='C');
  if(young.length&&Math.random()<0.6){const yp=pick(young);const kk=yp.kind==='P'?pick(['vel','brk']):(yp.skill==='二刀流'?pick(['meet','pow','vel','brk']):pick(['meet','pow']));const b4=yp[kk];yp[kk]=clamp(yp[kk]+5,20,99);const d=yp[kk]-b4;notes.push(d>0?('🌟 若手覚醒！ '+yp.name+' の'+STAT_JP[kk]+'が+'+d):('🌟 '+yp.name+' はすでに限界まで成長していた'));} // IMP39-13: 覚醒も実増分で表示する（99クランプで+0〜2でも「+5」固定だった）
  S.career.seasons++;S.year++;S.phase='draft';
  save();
  return '<br>📅 オフシーズン：'+(notes.map(esc).join(' / ')||'大きな動きなし')+'<br>次はドラフト会議！';
}
let draftList=[];
function openDraft(){
  // 候補は年ごとに1回だけ生成してセーブへ固定する（A4：パネルを開き直しても引き直せない）
  if(Array.isArray(S.draftList)&&S.draftList.length===3)draftList=S.draftList;
  else{const draftScale=Math.min(S.year*0.3,12);draftList=[genPlayer('B',Math.random()<0.5?'SR':'R',draftScale),genPlayer('P',Math.random()<0.5?'SR':'R',draftScale),genPlayer(Math.random()<0.5?'B':'P','R',draftScale)];draftList.forEach(p=>{p.age=ri(18,24);});S.draftList=draftList;save();} // ドラフト候補は若手（18〜24歳）にする（従来は通常生成の18〜32歳のままで、30歳の「ドラフト候補」が出ていた） // 年次スケールに上限を付ける（スカウト側の scoutBonus と揃え、後年に候補が過大に強くなるのを防ぐ）
  openPanel('🌱 '+S.year+'年目 ドラフト会議（1人選べる）',
   '<p>今年の目玉候補たち。選ばなかった選手は他球団へ…（候補はこの年の間は変わらない）</p>'+draftList.map((p,i)=>playerCard(p,' <button class="btn gold mini" onclick="chooseDraft('+i+')">この選手を指名</button>')).join(''));
  $('screen-home').classList.remove('hidden');
}
function chooseDraft(i){
  const p=draftList[i];if(!p)return;settleIdle(); // IMP41-5: 指名加入の前に旧レート確定
  S.draftList=null; // 指名したら候補は消費する
  // 登録枠（打者32人・投手16人）をスカウトと同じく尊重する：満杯なら加入せずTP+5に変換
  if(S.players.filter(x=>x.kind===p.kind).length>=(p.kind==='P'?16:32)){
    addTp(5);S.news.unshift('ドラフト指名の '+p.name+' は登録枠がいっぱいで入団できず、代わりにTP+5。'+S.year+'年目シーズン開幕。');
    S.standings=freshStandings();S.gameNo=1;S.phase='season';save();closePanel();showHome();refreshHUD();
    toast('枠がいっぱいで '+p.name+' は入団できず…代わりにTP+5');return;
  }
  S.players.push(p);
  S.news.unshift('ドラフトで '+p.name+'（'+p.rarity+'）を指名！ '+S.year+'年目シーズン開幕。');
  S.standings=freshStandings();S.gameNo=1;S.phase='season';sfx('gacha');save();closePanel();showHome();
  toast(p.name+' が入団！ '+S.year+'年目シーズン開幕！');
}
/* --- 初期化・イベント --- */
function bind(){
  $('btn-modal-ok').onclick=closeModal;
  $('btn-help').onclick=()=>{if(M&&!M.finished&&!$('screen-game').classList.contains('hidden')){toast('試合中はヘルプを開けないよ（投球が裏で進んでしまう）');return;}renderHelp();}; // 試合中にパネルを開けると投球が裏で進行して見逃し判定が進むため、試合中は開かない
  document.addEventListener('keydown',e=>{if(e.key==='Tab'){const cont=(!$('modal').classList.contains('hidden'))?$('modal-box'):((!$('screen-panel').classList.contains('hidden'))?$('screen-panel'):null);if(cont){const f=Array.from(cont.querySelectorAll('button:not([disabled]),textarea,input,select,a[href],[tabindex="0"]')).filter(el=>el.offsetParent!==null||el===document.activeElement);if(f.length){const first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}else if(!cont.contains(document.activeElement)){e.preventDefault();first.focus();}}}}});
  $('modal').addEventListener('click',e=>{if(e.target===$('modal')&&modalBackSafe){$('modal').classList.add('hidden');modalCb=null;modalStack=[];modalBackSafe=false;if(typeof cancelMatchStart==='function')cancelMatchStart(true);}}); // IMP42-4
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(!$('modal').classList.contains('hidden')||!$('screen-panel').classList.contains('hidden')))window.onNativeBack();}); // Esc でモーダル/パネルを閉じる（本体の戻る操作と同じ順序・扱い）
  document.addEventListener('keydown',e=>{ // IMP35-7: 守備中は数字キー 1〜9 でも球種を選べる（マウス/タッチなし環境での配球操作。モーダル・パネル表示中や試合画面以外では発火しない）
    if(!/^[1-9]$/.test(e.key))return;
    if(!$('modal').classList.contains('hidden')||!$('screen-panel').classList.contains('hidden'))return;
    if($('screen-game').classList.contains('hidden')||$('pitch-controls').classList.contains('hidden'))return;
    const btns=$('pitch-select').querySelectorAll('.pitch-btn:not(.rec)');const b=btns[+e.key-1];if(b){e.preventDefault();b.click();} /* IMP45: おすすめボタンを数字キー番号から外す */
  });
  document.addEventListener('keydown',e=>{ // IMP38-13: 攻撃中はキーでも打撃操作できる（Space=スイング／V=見送り／B=バント）。守備の数字キー（IMP35-7）と揃える。モーダル・パネル・入力欄フォーカス中は発火しない
    if(!$('modal').classList.contains('hidden')||!$('screen-panel').classList.contains('hidden'))return;
    if($('screen-game').classList.contains('hidden')||$('bat-controls').classList.contains('hidden'))return;
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT'))return;
    const k=(e.key||'').toLowerCase();
    if(e.key===' '){const b=$('btn-swing');if(b&&!b.disabled){e.preventDefault();b.click();}}
    else if(k==='v'){const b=$('btn-take');if(b&&!b.disabled){e.preventDefault();b.click();}}
    else if(k==='b'){const b=$('btn-bunt');if(b&&!b.disabled){e.preventDefault();b.click();}}
  });
  document.addEventListener('keydown',e=>{ // IMP39-19: 守備のリリースも Space で行える（打撃 IMP38-13 と揃える。メーター計測中だけ効き、モーダル・パネル・入力中は不発火）
    if(e.key!==' ')return;
    if(!$('modal').classList.contains('hidden')||!$('screen-panel').classList.contains('hidden'))return;
    if($('screen-game').classList.contains('hidden')||$('pitch-controls').classList.contains('hidden'))return;
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT'))return;
    if(typeof meterActive!=='undefined'&&meterActive){const b=$('btn-throw');if(b&&!b.disabled&&!b.classList.contains('hidden')){e.preventDefault();b.click();}}
  });
  const clb2=$('btn-cmtlog');if(clb2)clb2.onclick=()=>{window._cmtLogMode=!window._cmtLogMode;clb2.setAttribute('aria-pressed',window._cmtLogMode?'true':'false');clb2.textContent=window._cmtLogMode?'📜 実況に戻る':'📜 実況ログ';const c=$('commentary');if(window._cmtLogMode){c.innerHTML=cmtLog.length?cmtLog.map(x=>esc(x)).join('<br>'):'（まだ実況がない）';c.scrollTop=c.scrollHeight;}else if(cmtLog.length){c.textContent=cmtLog[cmtLog.length-1];}}; // IMP38-16: 実況ログの表示切替（ON の間は say が追記式になる）
  $('btn-save').onclick=()=>{save();toast('セーブした！（自動セーブもしてるよ）');};
  $('btn-mute').onclick=()=>{if(!S.settings)S.settings={se:1,crowd:1,mute:false};S.settings.mute=!S.settings.mute;$('btn-mute').textContent=S.settings.mute?'🔇':'🔊';$('btn-mute').setAttribute('aria-pressed',S.settings.mute?'true':'false');if(crowdNodes)crowdNodes.gain.gain.value=0.013*crowdMul();save();toast(S.settings.mute?'ミュートにした':'サウンドON');};
  $('btn-pinch').onclick=pinchHit;
  const prBtn=$('btn-pinchrun');if(prBtn)prBtn.onclick=pinchRun;
  const bSteal=$('btn-steal');if(bSteal)bSteal.onclick=onSteal;
  const bRelief=$('btn-relief');if(bRelief)bRelief.onclick=reliefPitch;
  $('screen-panel').addEventListener('click',e=>{if(e.target===$('screen-panel'))closePanel();});
  $('btn-speed').onclick=()=>{speedMul=speedMul>=3?1:speedMul+1;$('btn-speed').textContent='速度 '+speedMul+'x';if(!S.settings)S.settings={se:1,crowd:1,mute:false};S.settings.speed=speedMul;save();toast('試合スピード '+speedMul+'倍（次回も維持される）');}; // 1x→2x→3x の3段階。設定をセーブに残して再起動後も維持する
  const bCam=$('btn-cam');if(bCam)bCam.onclick=()=>{const modes=[['bat','打撃'],['pitch','投球'],['outfield','外野'],['follow','追従']];const nx=modes[(modes.findIndex(m=>m[0]===camMode)+1)%modes.length];camManualMode=nx[0];camManualUntil=performance.now()+20000;camMode=nx[0];bCam.textContent='📷 '+nx[1];toast('📷 カメラを'+nx[1]+'視点に切替（しばらくキープ）');};
  // ページを離れる/隠れる時に自動セーブ（試合の合間のデータ消失防止）
  document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(typeof M!=='undefined'&&M&&!M.finished){stopCrowd();try{if(window.NativeApp)NativeApp.keepAwake(false);}catch(e){}window._bgPaused=true;}}else if(window._bgPaused){window._bgPaused=false;if(typeof M!=='undefined'&&M&&!M.finished){startCrowd();try{if(window.NativeApp)NativeApp.keepAwake(true);}catch(e){}}}}); // IMP41-10: 試合中に背面へ移したら観客ループ音と画面常時点灯を止める（従来は保存だけで、背面でも音が鳴り続け電池を食った）。前面復帰時は試合中だけ戻す
  window.addEventListener('beforeunload',()=>{save();});
  $('btn-panel-close').onclick=closePanel;
  $('btn-play').onclick=()=>{ensureMissions();if(S.phase==='draft')openDraft();else startMatch();};
  $('btn-season').onclick=renderSeason;const bSet=$('btn-settings');if(bSet)bSet.onclick=()=>{if(M&&!M.finished&&!$('screen-game').classList.contains('hidden')){toast('試合中は設定を開けないよ');return;}renderSettings();}; // IMP41-16
  $('btn-roster').onclick=renderRoster;
  $('btn-scout').onclick=()=>renderScout();
  $('btn-stadium').onclick=renderStadium;
  $('btn-records').onclick=renderRecords;
  $('btn-missions').onclick=renderMissions;
  $('btn-idle').onclick=()=>{const a=idleAmount();if(a<=0){toast('まだ貯まってない。放置や試合で観客を増やそう');return;}touch();addCoins(a);S.lastIdle=Date.now();S.idleAccrued=0;S.idleBankMins=0;sfx('coin');popupN('+'+fmt(a)+' コイン','#ffd94d');save();refreshHUD();toast('観客収入 '+fmt(a)+'コイン 受け取った！');}; // IMP40-7/17: 受け取りは addCoins 経由にし、確定分もリセットする
  $('btn-swing').onclick=onSwing;$('btn-take').onclick=onTake;$('btn-bunt').onclick=onBunt;
  $('btn-throw').onclick=onThrow;
  $('btn-sim-half').onclick=simHalf;$('btn-sim-game').onclick=simGame;
  $('btn-quit-game').onclick=()=>{if(!M||M.finished)return;modal('棄権の確認','<div class="center">棄権すると、この試合は敗戦扱いになる。本当にやめる？<br><br><button class="btn danger" onclick="doForfeit()">棄権する（敗戦）</button></div>',null,'やめない（試合に戻る）');}; // ネイティブconfirmでなくゲーム内モーダルで確認（H15/H16の統一に合わせる。WebViewでも止まらない）
  $('photo-input').addEventListener('change',onPhotoFile);
  // ミートカーソルのドラッグ操作（プロスピA式）
  const czone=$('cursor-zone');
  const setCursor=e=>{const r=czone.getBoundingClientRect();cursorPos={x:clamp((e.clientX-r.left)/r.width,0.02,0.98),y:clamp((e.clientY-r.top)/r.height,0.02,0.98)};cursorMoved=true;
    $('cursor-ring').style.left=(cursorPos.x*100)+'%';$('cursor-ring').style.top=(cursorPos.y*100)+'%';};
  czone.addEventListener('pointerdown',e=>{e.preventDefault();setCursor(e);
    const mv=ev2=>setCursor(ev2);const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);});
  czone.addEventListener('keydown',e=>{ // ミートカーソルのキーボード代替（矢印キー）：ポインタ操作ができない環境でも aimBonus を得られるように
    const step=0.07;let dx=0,dy=0;
    if(e.key==='ArrowLeft')dx=-step;else if(e.key==='ArrowRight')dx=step;else if(e.key==='ArrowUp')dy=-step;else if(e.key==='ArrowDown')dy=step;else return;
    e.preventDefault();cursorPos={x:clamp(cursorPos.x+dx,0.02,0.98),y:clamp(cursorPos.y+dy,0.02,0.98)};cursorMoved=true;
    $('cursor-ring').style.left=(cursorPos.x*100)+'%';$('cursor-ring').style.top=(cursorPos.y*100)+'%';});
  document.addEventListener('click',()=>ac(),{once:true});
}
window.addEventListener('load',()=>{
  load();ensureMissions();bind();preloadExtModels();try{initGL();}catch(e){window._noGL=true;}if(window._noGL)setInterval(()=>{stepTweens(0.05);tickMeter(performance.now());},50); // 3Dなし時は描画ループが無いため、演出タイマー（tween）とメーター針だけはインターバルで駆動する（これが無いと投球判定まで進まず試合が止まる）
  S._night=false;buildStadium();showHome();if(window._corruptNotice){window._corruptNotice=false;setTimeout(()=>{try{toast('⚠ セーブが壊れていたため新規開始になった。ヘルプの「退避データから復元を試す」から戻せることがある',6000);}catch(_){}},800);} // IMP41-17: 破損退避の案内
  if(window._noGL)toast('⚠ 3Dライブラリを読み込めなかったため、3D表示なしで起動したよ（オフラインの初回など。通信が戻ったら再読み込みしてね）',6000);
  try{if(window.NativeApp)NativeApp.scheduleDaily(9,0,'ドリームペナント3D','デイリーミッションが更新されたよ！ 今日の試合が待ってる');}catch(e){}
  if(S.settings&&S.settings.mute){$('btn-mute').textContent='🔇';$('btn-mute').setAttribute('aria-pressed','true');}
  if(S.settings&&S.settings.speed>=1&&S.settings.speed<=3){speedMul=S.settings.speed;$('btn-speed').textContent='速度 '+speedMul+'x';} // 前回選んだ試合スピードを復元
  setInterval(()=>{if(!$('screen-home').classList.contains('hidden'))refreshHUD();},5000); // HUDの全更新はホーム表示中だけ（試合中に5秒ごとのDOM全更新が走り続けないように）
  setInterval(()=>{if(!saveDirty)return;if(M&&!M.finished&&M.busy)return;save();},20000); // 自動セーブは前回保存から変化があった時だけ。試合の投球・演出の最中（M.busy）は全量JSON化を避けて次の機会に回す
});
