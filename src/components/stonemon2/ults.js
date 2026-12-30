// 🌟 스톤몬별 고유 필살기 (150종) — Q 공격을 맞혀 스택을 다 쌓으면 R 로 한 번 쓴다
//  새 스톤몬을 도감에 추가하면 여기에도 한 줄: '이름': ['필살기 이름', '@탄 모양 동작:수치:수치 동작:수치 …']
//  동작은 왼쪽부터 차례로 나가고, 피해는 동작 수와 상관없이 전체 합이 비슷하도록 자동으로 나뉜다
//   ring:개수:번 둥글게 쏘기 · fan:개수:번 부채꼴 · hom:개수 따라가는 탄 · rain:개수:크기 하늘에서 낙하 · quake:번:크기 땅울림 · beam:줄기:굵기:회전 광선
//   dash:번 연속 돌진 · leap:크기 뛰어올라 찍기 · warp:번 순간이동 베기 · mark:번 상대를 가르는 칼자국 · bite:크기 거대한 턱 · pack:마리 분신 무리 · march:걸음:방향 솟아나는 기둥
//   orbit:개수:시간 맴도는 구슬 · tide:겹 밀려오는 파도 · chain:번 연쇄 번개 · fog:크기 남는 안개 · pull:크기 끌어당기기 · roar:크기 / freeze:크기 묶어 두기 · guard:시간 방패 · heal:% 회복 · power:시간 힘 +35%
import { DEX } from './species.js';

export const ULT_MAX = 12; // 필살기에 필요한 Q 적중 수
const T = {
  티랑이: ['꼬마 폭군의 첫 포효', '@flame roar:80 bite:44 ring:10'], 티톱이: ['세 뿔 방패 돌격', '@leaf guard:90 dash:2 march:5'], 브라키: ['하늘다리 내려찍기', '@rock march:8 quake:1:60'], 프테리: ['꼬마 돌풍 곡예', '@feather orbit:4:90 fan:5'], 화염랩터: ['용암 위의 질주', '@flame dash:3 fan:7'],
  빙결맘모스: ['절대영도의 발걸음', '@ice quake:3:44 freeze:120'], 불꼬미: ['꼬리불 폭죽놀이', '@spark hom:6 ring:8'], 마그둥: ['등껍질 대분화', '@rock quake:1:50 rain:8:24'], 재투리: ['불똥 재채기', '@spark fan:9:3'], 화르노: ['달아오른 쌍뿔', '@horn dash:2 mark:2'],
  용암등: ['용암 골판 세우기', '@flame march:5:4'], 불새룡: ['분화구의 날개', '@feather ring:12:2 leap:46'], 숯톱스: ['꺼지지 않는 숯불 방벽', '@flame guard:120 orbit:6:120'], 코로나: ['두 번째 태양', '@sun rain:1:90 ring:18 beam:8:6'], 잎새랩: ['나뭇잎 숨바꼭질', '@leaf warp:3 fan:5'],
  덩굴목: ['숲 그네 휘두르기', '@leaf pull:90 beam:2:12:3'], 버섯고: ['포자 대폭발', '@shroom fog:60 ring:14 quake:2'], 포자토: ['통통 포자 파티', '@spore leap:34 leap:34 leap:40'], 독꼬리: ['꼬리 가시 난사', '@thorn fan:5:4'], 가시덩: ['가시덤불 감옥', '@thorn pull:70 march:4:6'],
  늪악이: ['늪에서 솟는 턱', '@fang bite:40 bite:52'], 꽃톱스: ['봄맞이 꽃보라', '@petal heal:12 orbit:5:90 ring:12'], 맹독나비룡: ['보랏빛 가루 폭풍', '@spore fog:50 fog:66 hom:5'], 나무껍질: ['고목 들이받기', '@leaf dash:1 quake:2:50'], 숲의왕: ['천 년 숲의 심판', '@leaf heal:15 march:6:6 beam:4:8'],
  꽁꽁이: ['콧물 고드름 난리', '@ice rain:10:18'], 서리랩: ['빙판 위의 추격', '@claw dash:2 freeze:80 dash:1'], 빙하목: ['빙하 기둥 세우기', '@ice march:7:2 freeze:90'], 고드름톱: ['고드름 창살', '@ice guard:70 rain:9:22'], 눈보라익: ['눈보라를 거느린 날개', '@snow orbit:7:130 fan:9'],
  펭귀룡: ['배치기 미끄럼', '@snow dash:4'], 백야: ['지지 않는 밤', '@moon freeze:150 beam:6:7:2'], 물방울이: ['통통 물수제비', '@bubble hom:4 hom:6'], 파도목: ['등에 태운 파도', '@drop tide:2'], 집게도사: ['아픈 집게 악수', '@claw mark:2 bite:46'],
  심해룡: ['달빛 없는 해구', '@bubble pull:140 tide:3'], 찌릿이: ['머리카락 쭈뼛', '@bolt chain:3 ring:9'], 번개뿔: ['번쩍 하고 옆자리', '@bolt warp:2 chain:4'], 뇌조룡: ['천둥보다 먼저', '@feather warp:1 rain:7:22 chain:3'], 콩알돌: ['데굴데굴 돌무더기', '@rock dash:2 rain:6:20'],
  바위곰: ['겨울잠 방해 금지', '@claw roar:90 quake:2:56'], 모래상어룡: ['모래 속 등지느러미', '@fang march:9 bite:50'], 산맥룡: ['산이 일어서는 날', '@rock quake:4:46 guard:90'], 솔바람: ['가지 끝 인사', '@leaf fan:3:5'], 회오리랩: ['발밑의 회오리', '@claw pull:80 warp:3'],
  꼬마렉스: ['내가 제일 커!', '@star power:240 roar:70 bite:40'], 검치냥: ['낮잠 깬 송곳니', '@fang dash:1 mark:3'], 뼈다귀룡: ['백만 년의 허기', '@bone bite:48 ring:16 bite:60'], 엄니코: ['코끝 물대포', '@drop beam:1:13 tide:1'], 장갑돌이: ['돌돌 말아 굴리기', '@shell guard:60 dash:3'],
  스톤몬왕: ['돌알 백오십 개의 부름', '@star pull:120 rain:9:28 ring:20 beam:6:8'], 티라노스: ['용암 가시 포효', '@flame roar:100 march:6:2'], '패왕 티라렉스': ['화산의 왕관', '@flame roar:110 bite:66 rain:6:30'], 케톱스: ['햇볕 충전 박치기', '@leaf heal:14 dash:2'], 트리케라: ['무리의 맨 앞', '@horn guard:70 pack:4'],
  '대지의 트리케라톱스': ['등 위의 작은 숲', '@leaf guard:90 march:7:4 heal:10'], 브퉁이: ['꼬리 물기둥', '@drop march:6 ring:8'], 브라키오: ['호수 거인의 분수', '@drop rain:12:20'], '창공의 브라키오사우루스': ['구름 위의 폭우', '@drop fog:70 rain:14:22'], 랩텅이: ['꼬마 낫발톱', '@claw warp:2 mark:1'],
  랩토스: ['포위 신호', '@claw pack:6'], '질풍의 벨로키랩터': ['깃털 하나의 잔상', '@feather warp:5 mark:2'], 프테라: ['돌알 도둑 급강하', '@feather leap:44 fan:6'], 프테라노돈: ['해안선 활강', '@feather dash:1 tide:2'], '폭풍의 케찰코아틀': ['하늘을 덮는 날개', '@feather pull:110 orbit:8:120 chain:4'],
  파키파: ['무지개 골판 경고', '@star ring:10:3'], 파키로스: ['네 갈래 꼬리 가시', '@thorn beam:4:9 quake:1:70'], 도치: ['밤송이 변신', '@thorn guard:50 ring:16'], 가시도치: ['산사태 구르기', '@rock dash:3 march:6'], 토롱이: ['볼 가득 열매 뱉기', '@seed fan:7:2 heal:8'],
  토로롱: ['나무 꼭대기 뜀뛰기', '@leaf leap:40 leap:56'], 콩이: ['콩알 새싹 총총', '@seed hom:7'], 콩덩굴: ['덩굴 채찍 두 줄기', '@leaf beam:2:10 pull:60'], '거목룡 콩고르': ['콩 한 알이 숲이 되다', '@leaf march:5:8 quake:2:60'], 도도: ['다 주워 먹기', '@fang pull:70 bite:40'],
  도도렉스: ['바위째 와그작', '@rock bite:56 heal:16'], 이구아나: ['꾸벅꾸벅 꼬리치기', '@leaf orbit:3:80 heal:10'], 이구아: ['덩굴 근육 조이기', '@thorn pull:60 pull:80'], 이구아노돈: ['엄지 송곳 꿰뚫기', '@horn beam:1:16 mark:1'], 프시타: ['톡톡 부리 쪼기', '@seed fan:4:6'],
  스피노: ['주황 돛 낚시', '@fang pull:100 bite:54'], '강철돛 스피노사우루스': ['거꾸로 흐르는 강', '@drop tide:4 bite:60'], 모사리: ['웃는 얼굴의 소용돌이', '@bubble pull:90 ring:10'], 모사사우루스: ['두 줄 이빨의 심해', '@fang tide:1 bite:70'], 수코: ['늪 동굴 통째 삼키기', '@fang bite:58'],
  수코미무스: ['갈고리 발톱 낚아채기', '@claw pull:80 mark:3'], 크로노: ['물웅덩이 왕의 목덜미', '@bubble hom:8 tide:1'], 크로노사우루스: ['얼음 바다 밑 수천 년', '@fang freeze:110 bite:72 tide:2'], 플레시오: ['호수 요정의 노래', '@note ring:9:2 heal:14'], 엘라스모: ['물결 없는 유영', '@bubble orbit:6:100 tide:1'],
  암모: ['둥실둥실 나선 껍데기', '@shell orbit:5:110'], 암모나이트: ['진줏빛 바다 지도', '@shell orbit:6:90 beam:5:6'], 딜로: ['목주름 독액 세례', '@spore fan:8:2 fog:44'], 딜로포사우루스: ['쌍볏 맹독 무도회', '@spore warp:3 fog:64'], 안킬로: ['이빨 반짝 물살 추격', '@fang dash:2 tide:1'],
  팽이: ['팽글팽글 등딱지', '@shell orbit:4:100 dash:2'], 바고: ['진흙탕 일광욕', '@rock fog:70 heal:18'], 가르고: ['문지기의 꼬리 곤봉', '@rock mark:1 quake:2:52'], 디메토: ['박치기 연습 서른 번', '@star dash:5'], 파키케팔로: ['가시 왕관 박치기', '@horn dash:1 roar:90 quake:1:64'],
  코기: ['도깨비불 장난', '@spark hom:5 fog:46'], 디메트로돈: ['달아오른 돛', '@flame power:300 ring:12:2'], 파라: ['폭포보다 큰 나팔', '@note roar:100 fan:7:2'], 파라사우롤로푸스: ['비를 부르는 합주', '@note ring:12 rain:10:24'], 켄트라: ['바위틈 독가시', '@thorn march:4:4 fog:40'],
  디크라: ['얼룩 독안개', '@spore fog:58 orbit:4:80'], 볼로: ['온천 증기 폭발', '@bubble quake:2:48 ring:12'], 코리토: ['폭포 물보라 빙검', '@ice mark:2 fan:7'], 투구게: ['뒤집힌 꼬리창', '@horn beam:1:12 guard:60'], '대왕 투구게': ['사억 년 갑각 돌진', '@shell guard:90 dash:1 beam:3:9'],
  라돈: ['하늘을 불태우는 왕', '@flame leap:70 rain:12:26 orbit:6:100'], 카르노: ['알을 지키는 어미', '@claw guard:60 dash:2 bite:50'], 메머: ['폭포 아래 엄니질', '@ice freeze:70 mark:2'], 매머드: ['빙벽을 가르는 엄니', '@ice beam:2:14 freeze:120'], 마크라: ['초원 무리 대질주', '@rock pack:8'],
  타이거: ['놓지 않는 송곳니', '@fang pull:50 bite:48 bite:48'], 스밀로돈: ['빙하기 왕의 사냥', '@fang warp:2 bite:64'], 다이어: ['협곡을 울리는 하울링', '@snow roar:120 pack:5'], 도쿠: ['동굴 독버섯 만찬', '@shroom rain:6:26 fog:52'], 메가테: ['집채만 한 앞발', '@claw quake:1:84'],
  글립토: ['끄떡없는 둥근 갑옷', '@shell guard:150 quake:1:66'], 파치: ['이마 혹 바위깨기', '@rock leap:50 quake:1:76'], 알로: ['남빛 협곡 사냥', '@claw dash:2 bite:56'], 알로사우루스: ['쥐라기의 처형자', '@claw roar:100 warp:3 bite:70'], 스테고: ['불꽃 두른 꼬리창', '@horn beam:3:11 march:5:2'],
  사우로: ['땅울림 산책', '@rock quake:5:36'], 모노: ['외뿔 집중 낙뢰', '@bolt rain:5:34'], 플라토: ['고집불통 프릴', '@shell guard:110 roar:80 dash:1'], 데이노: ['정전기 깃털 세우기', '@feather chain:5 fan:6'], 미크로: ['나무 사이 활공', '@feather warp:4'],
  아비: ['부엉이 눈의 밤사냥', '@moon hom:6 leap:48'], 아파토: ['상승기류 맴돌기', '@flame orbit:8:90 rain:4:28'], 하드로: ['분홍 무리 소집', '@petal pack:5 heal:12'], 테리지: ['덩굴 베는 낫', '@claw mark:4'], 바리오: ['온천가 갈고리', '@claw beam:3:8 warp:2'],
  에오랍토르: ['새벽의 첫 사냥', '@star warp:3 ring:14'], 유타랍토르: ['신수를 물린 낫발톱', '@claw dash:3 mark:5'], 디노: ['태초의 분노', '@flame power:300 roar:120 bite:60 ring:14'], 기가노: ['수천 마리의 허기', '@fang bite:54 bite:66 bite:80'], 기가: ['지하 호수의 거신', '@drop quake:3:50 tide:3'],
  아르젠: ['유적까지 한 걸음', '@drop leap:84 tide:2'], 티타노: ['고대 신전 내려놓기', '@rock rain:1:100 quake:3:60'], 테라토: ['늪 그림자 매복', '@fang warp:1 bite:74 fog:60'], 사르코: ['소리보다 빠른 채찍', '@leaf beam:5:10:4 pull:90'], 리오플레우로돈: ['심연에서 본 별빛', '@star pull:120 rain:11:24 bite:64'],
  '천공신 케찰': ['바람이 멈추는 순간', '@feather freeze:140 orbit:10:120 ring:18'], '빙결신수 크리오란': ['만년설의 숨결', '@snow freeze:160 rain:12:28 beam:6:9'], '뇌제신수 볼트리온': ['뇌운을 달리는 발굽', '@bolt dash:3 chain:6 rain:6:30'], '태고신수 가이아론': ['세계수가 꽃피는 길', '@petal heal:20 march:8:6 ring:16'], 오메가렉스: ['마지막 포식', '@fang pull:150 bite:90 ring:20 dash:2'],
};
const SPARE = ['돌알의 숨은 힘', '@star ring:14 quake:1:70']; // 새 스톤몬에 아직 필살기를 안 적었을 때

let A = null; // arena.js 의 때리기 · 쏘기 도구
export const wire = (api) => { A = api; };
const PI2 = Math.PI * 2;
const foes = (b, f, R = 320) => b.fs.filter((o) => o !== f && !o.out && !(o.drop > 0) && !o.hide && o.team !== f.team && A.dist(o, f) < R).sort((p, q) => A.dist(p, f) - A.dist(q, f));
const near = (b, f) => foes(b, f)[0];
const spot = (b, f, d = 90) => { const o = near(b, f); return o ? { x: o.x, y: o.y, o } : { x: A.clamp(f.x + Math.cos(f.a) * d, 24, b.w - 24), y: A.clamp(f.y + Math.sin(f.a) * d, 34, b.h - 20) }; };
const aim = (b, f) => { const o = near(b, f); return o ? A.angle(f, o) : f.a; };
const shot = (c, x, y, a, v, o) => c.b.shots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 6, life: 70, pow: c.pow, el: c.el, from: c.f, ult: c, pierce: 1, look: c.look, ...o });
const zone = (c, o) => A.zone(c.b, c.f, { el: c.el, pow: c.pow, warn: 3, life: 8, ult: c, ...o });
const reach = (c, r) => { const o = near(c.b, c.f), d = o ? A.dist(o, c.f) + 12 : 0; return d < 190 ? Math.max(r, d) : r; }; // 가까운 상대에게는 꼭 닿게
const face = (f, a) => { f.a = a; if (Math.abs(Math.cos(a)) > 0.2) f.face = Math.cos(a) > 0 ? 1 : -1; };

// 동작마다: w 피해 몫 · hits 한 상대가 맞는 예상 횟수 · n 반복 · gap 간격 · rest 다음 동작까지 · run(c, 몇 번째, 수치…)
const OPS = {
  ring: { w: 1, hits: (n, r = 1) => r * 0.9, n: (n, r = 1) => r, gap: 13, rest: 10, run(c, i, n) { const hit = [], o = i * 0.24; for (let k = 0; k < n; k++) shot(c, c.f.x, c.f.y - 6, (k / n) * PI2 + o, 3.3, { hit, life: 64, home: 0.05 }); A.ev(c.b, `el_${c.el}`, { x: c.f.x, y: c.f.y, soft: 1 }); } },
  fan: { w: 1, hits: (n, r = 1) => r * 1.5, n: (n, r = 1) => r, gap: 8, rest: 10, run(c, i, n) { const a = aim(c.b, c.f), s = Math.min(0.17, 1.5 / n); face(c.f, a); c.f.lunge = 7; for (let k = 0; k < n; k++) shot(c, c.f.x, c.f.y - 6, a + (k - (n - 1) / 2) * s, 4.7, { life: 48, r: 5 }); A.ev(c.b, 'spit', { soft: 1 }); } },
  hom: { w: 1, hits: (n) => n * 0.8, n: (n) => n, gap: 5, rest: 30, run(c, i, n) { const a = aim(c.b, c.f) + (i - (n - 1) / 2) * 0.55; shot(c, c.f.x, c.f.y - 8, a, 3.1, { home: 0.17, life: 120, pierce: 0, fly: 1 }); A.ev(c.b, 'spit', { soft: 1 }); } },
  rain: { w: 1.1, hits: (n) => (n === 1 ? 1 : n * 0.6), n: (n) => n, gap: 6, rest: 20, run(c, i, n, r) { const L = foes(c.b, c.f), o = i % 2 ? L[(i >> 1) % Math.max(1, L.length)] : L[0], P = o || spot(c.b, c.f), j = n === 1 ? 0 : r * 0.7, w = n === 1 ? 34 : 15; zone(c, { x: P.x + (o ? o.vx * w * 0.5 : 0) + (c.b.rnd() - 0.5) * j, y: P.y + (o ? o.vy * w * 0.5 : 0) + (c.b.rnd() - 0.5) * j, r, warn: w, fall: 1, glyph: c.look, bolt: c.look === 'bolt', stun: n === 1 ? 30 : 0 }); } },
  quake: { w: 1.1, hits: (n, r = 48) => Math.max(1, n * 0.75), n: (n) => n, gap: 12, rest: 10, run(c, i, n, r = 48) { zone(c, { r: reach(c, r + 28) + i * 26, stun: 24, look: 'crack' }); A.ev(c.b, 'boom', { x: c.f.x, y: c.f.y, big: i === n - 1 }); } },
  beam: { w: 1.2, hits: (n, w, s) => (s ? 1.7 : 1), n: () => 1, gap: 1, rest: 26, run(c, i, n, w = 9, s = 0) { const a = aim(c.b, c.f); face(c.f, a); for (let k = 0; k < n; k++) zone(c, { shape: 'line', a: a + (k / n) * PI2, r: 420, wide: w, warn: 9, life: s ? 62 : 22, beam: 1, stick: 1, spin: s * 0.014, again: s ? 24 : 0 }); A.ev(c.b, 'zap', {}); } },
  dash: { w: 1.1, hits: (n) => n * 0.9, n: (n) => n, gap: 18, rest: 8, run(c, i) { const f = c.f, L = foes(c.b, f), o = L[i % Math.max(1, Math.min(3, L.length))], a = o ? A.angle(f, o) : f.a; f.leap = null; f.roll = 0; f.stun = 0; Object.assign(f, { dash: 15, da: a, dv: 7.2, dp: c.pow, dh: [], del: c.el, dult: c }); f.inv = Math.max(f.inv, 22); face(f, a); A.ev(c.b, 'sk_dash', { x: f.x, y: f.y - 8 }); } },
  leap: { w: 1.1, hits: () => 1, n: () => 1, gap: 1, rest: 34, run(c, i, r) { const f = c.f, P = spot(c.b, f); f.dash = 0; f.roll = 0; f.leap = { t: 0, n: 28, x0: f.x, y0: f.y, x1: P.x, y1: P.y + 6, high: 1 }; f.inv = Math.max(f.inv, 34); zone(c, { x: P.x, y: P.y, r: r + 8, warn: 27, stun: 20, push: 3, look: 'crack' }); A.ev(c.b, 'flap', { x: f.x, y: f.y }); } },
  warp: { w: 1.1, hits: (n) => n * 0.95, n: (n) => n, gap: 11, rest: 10, run(c, i) { const f = c.f, L = foes(c.b, f), o = L[i % Math.max(1, Math.min(3, L.length))]; f.dash = 0; f.leap = null; A.ev(c.b, 'sk_blink', { x: f.x, y: f.y - 8 }); if (o) { const a = c.b.rnd() * PI2; f.x = A.clamp(o.x + Math.cos(a) * (o.r + 16), 16, c.b.w - 16); f.y = A.clamp(o.y + Math.sin(a) * (o.r + 16), 26, c.b.h - 10); face(f, A.angle(f, o)); } f.inv = Math.max(f.inv, 18); f.lunge = 7; zone(c, { r: 44, warn: 2, look: 'slash', a: f.a, stun: 12 }); A.ev(c.b, 'slash', {}); } },
  mark: { w: 1, hits: (n) => n, n: (n) => n, gap: 8, rest: 12, run(c, i) { const P = spot(c.b, c.f), a = 0.7 + i * 1.25; zone(c, { shape: 'line', x: P.x - Math.cos(a) * 66, y: P.y - Math.sin(a) * 66, a, r: 132, wide: 8, warn: 5, life: 9, beam: 1 }); A.ev(c.b, 'slash', {}); } },
  bite: { w: 1.1, hits: () => 1, n: () => 1, gap: 1, rest: 28, run(c, i, r) { const P = spot(c.b, c.f); zone(c, { x: P.x + (P.o ? P.o.vx * 8 : 0), y: P.y + (P.o ? P.o.vy * 8 : 0), r, warn: 18, life: 10, look: 'jaw', track: P.o, stun: 16 }); } },
  pack: { w: 1.1, hits: (n) => n * 0.8, n: (n) => n, gap: 6, rest: 24, run(c, i) { const P = spot(c.b, c.f), a = (i % 2 ? Math.PI : 0) + (c.b.rnd() - 0.5) * 1.1; shot(c, P.x - Math.cos(a) * 150, P.y - Math.sin(a) * 150, a, 6.2, { look: 'ghost', sid: c.sid, r: 13, life: 50, far: 1, push: 2 }); A.ev(c.b, 'flap', {}); } },
  march: { w: 1, hits: () => 1, n: (n) => n, gap: 4, rest: 14, run(c, i, n, d = 1) { if (!i) c.mem = { x: c.f.x, y: c.f.y, a: aim(c.b, c.f), hit: Array.from({ length: d }, () => []) }; const m = c.mem; for (let k = 0; k < d; k++) { const a = m.a + (k / d) * PI2, q = 28 + i * 24; zone(c, { x: m.x + Math.cos(a) * q, y: m.y + Math.sin(a) * q, r: 21, life: 14, hit: m.hit[k], look: 'pillar', glyph: c.look, stun: 14 }); } A.ev(c.b, 'chip', { x: m.x, y: m.y, soft: 1 }); } },
  orbit: { w: 1, hits: (n, L = 100) => (L / 26) * (n < 5 ? 0.34 : 0.5), n: () => 1, gap: 1, rest: 18, run(c, i, n, L = 100) { for (let k = 0; k < n; k++) shot(c, c.f.x, c.f.y, 0, 0, { orb: (k / n) * PI2, life: L, r: 8, far: 1, again: 26 }); A.ev(c.b, `el_${c.el}`, { x: c.f.x, y: c.f.y, soft: 1 }); } },
  tide: { w: 1.1, hits: (n) => n, n: (n) => n, gap: 17, rest: 26, run(c) { const f = c.f, a = aim(c.b, f), hit = []; face(f, a); for (let k = -5; k <= 5; k++) shot(c, f.x - Math.cos(a) * 26 - Math.sin(a) * k * 14, f.y - Math.sin(a) * 26 + Math.cos(a) * k * 14, a, 3.8, { look: 'wave', r: 9, life: 62, hit, push: 3.5, far: 1 }); A.ev(c.b, 'sk_surf', { x: f.x, y: f.y }); } },
  chain: { w: 1, hits: (n) => n * 0.75, n: (n) => n, gap: 6, rest: 12, run(c, i) { if (!i) c.mem = { x: c.f.x, y: c.f.y - 8, id: -1 }; const m = c.mem, L = foes(c.b, c.f, 380), o = L.filter((e) => e.id !== m.id).sort((p, q) => A.dist(p, m) - A.dist(q, m))[0] || L[0]; if (!o) return; const to = { x: o.x, y: o.y - o.n * 0.3 }, from = o.id === m.id ? { x: o.x + (c.b.rnd() - 0.5) * 40, y: o.y - 130 } : m; zone(c, { x: from.x, y: from.y, x1: to.x, y1: to.y, r: 1, pow: 0, warn: 0, life: 11, look: 'arc', dead: 1 }); A.strike(c.g, c.b, o, c.f, c.pow, c.el, { ult: c, pierce: 1, stun: 14 }); A.ev(c.b, 'zap', {}); c.mem = { ...to, id: o.id }; } },
  fog: { w: 1, hits: () => 2.4, n: () => 1, gap: 1, rest: 18, run(c, i, r) { const P = spot(c.b, c.f); zone(c, { x: P.x, y: P.y, r, warn: 8, life: 170, linger: 1, slow: 40 }); } },
  pull: { w: 0.8, hits: () => 1, n: () => 1, gap: 1, rest: 50, run(c, i, r) { const P = spot(c.b, c.f); c.b.wells.push({ x: P.x, y: P.y, r: r + 20, t: 0, life: 44, c, pow: c.pow }); A.ev(c.b, 'wind', {}); } },
  roar: { w: 0.4, hits: () => 1, n: () => 1, gap: 1, rest: 16, run(c, i, r) { zone(c, { r: reach(c, r + 20), warn: 2, life: 16, look: 'roar', stun: 50, slow: 110, push: 3 }); A.ev(c.b, 'roar', { x: c.f.x, y: c.f.y }); } },
  freeze: { w: 0.45, hits: () => 1, n: () => 1, gap: 1, rest: 18, run(c, i, r) { zone(c, { r: reach(c, r + 10), warn: 3, life: 18, look: 'frost', stun: 60, slow: 170 }); A.ev(c.b, 'sk_freeze', { x: c.f.x, y: c.f.y - 8 }); } },
  guard: { w: 0.22, free: 1, n: () => 1, gap: 1, rest: 4, run(c, i, t) { c.f.shield = Math.max(c.f.shield, t); A.ev(c.b, 'sk_shield', { x: c.f.x, y: c.f.y - 8 }); } },
  heal: { w: 0.32, free: 1, n: () => 1, gap: 1, rest: 4, run(c, i, p) { c.f.hp = Math.min(c.f.max, c.f.hp + (c.f.max * p) / 100); A.pop(c.b, c.f, '회복!', 0); A.ev(c.b, 'heal', { x: c.f.x, y: c.f.y - 8 }); } },
  power: { w: 0.28, free: 1, n: () => 1, gap: 1, rest: 4, run(c, i, t) { c.f.power = Math.max(c.f.power, t); A.pop(c.b, c.f, '힘이 솟는다!', 0); A.ev(c.b, 'heal', { x: c.f.x, y: c.f.y - 8 }); } },
};

export const ULTS = {};
for (const s of DEX) {
  const [name, code] = T[s.name] || SPARE, q = code.split(' '), look = q.shift().slice(1);
  const seq = q.map((k) => { const [op, ...v] = k.split(':'); return { op, v: v.map(Number) }; }), sum = seq.reduce((a, e) => a + OPS[e.op].w, 0);
  for (const e of seq) { const O = OPS[e.op]; e.n = O.n(...e.v); e.pow = O.free ? 0 : O.w / sum / O.hits(...e.v); }
  ULTS[s.id] = { name, code, look, seq, all: 2.9 + s.tier * 0.15 };
}
export function castUlt(g, b, f) { // 가까이에 상대가 없으면 쓰지 않고 스택을 지킨다
  const U = ULTS[f.sid], L = foes(b, f, 210); if (!L.length) return false; for (const o of L) if (!o.leap) { o.stun = Math.max(o.stun, 32); o.dash = 0; o.vx = o.vy = 0; } b.casts.push({ g, b, f, sid: f.sid, el: f.el, look: U.look, U, i: 0, k: 0, wait: 0, pow: 0, cap: U.all * 1.25, dealt: {} }); f.ult = 0; f.inv = Math.max(f.inv, 40); f.stun = 0; f.slow = 0;
  b.cut = { t: 0, n: 40, sid: f.sid, name: U.name, el: f.el }; b.ultN = (b.ultN || 0) + 1; A.ev(b, 'ult', { x: f.x, y: f.y }); return true;
}
export function stepUlts(g, b) {
  for (let i = b.casts.length - 1; i >= 0; i--) {
    const c = b.casts[i]; if (c.f.out) { b.casts.splice(i, 1); continue; } if (c.wait > 0) { c.wait--; continue; }
    const e = c.U.seq[c.i]; if (!e) { b.casts.splice(i, 1); continue; } const O = OPS[e.op]; c.pow = e.pow * c.U.all; O.run(c, c.k, ...e.v); if (++c.k >= e.n) { c.i++; c.k = 0; c.wait = O.rest; } else c.wait = O.gap - 1;
  }
  for (let i = b.wells.length - 1; i >= 0; i--) { // 끌어당기는 소용돌이
    const w = b.wells[i]; w.t++; for (const o of b.fs) { if (o.out || o === w.c.f || o.team === w.c.f.team || o.drop > 0 || o.hide || o.leap) continue; const d = Math.hypot(o.x - w.x, o.y - w.y); if (d < w.r && d > 6) { const k = (o.boss ? 0.55 : 1.5) * (1 - (d / w.r) * 0.4); o.x += ((w.x - o.x) / d) * k; o.y += ((w.y - o.y) / d) * k; } }
    if (w.t >= w.life) { b.wells.splice(i, 1); zone({ ...w.c, pow: w.pow }, { x: w.x, y: w.y, r: Math.max(48, w.r * 0.6), warn: 0, look: 'crack', push: 4, ult: w.c }); A.ev(b, 'boom', { x: w.x, y: w.y }); }
  }
}
