// Identidade visual do documento do plano de trabalho.
// Personaliza os tokens de cor e a fonte com a TUA identidade visual.
// Copiado do gerar-proposta do CRM: o CSS é fixo aqui, o modelo só escolhe
// classes. Paleta: #0E1136 azul-noite, #E91E8B pink, #5E2B97 roxo, #F5C13D
// dourado, branco, Montserrat.
export const MARCA_TOPBAR = "ISABELDIGITALL · GESTÃO DE REDES SOCIAIS";
export const INICIAL = "I";

// CSS base do gerador de PROPOSTAS (skill-proposta-comercial, CSS BASE TOKENIZADO)
// com o :root preenchido com estes tokens. Fixo, o modelo nunca
// escreve CSS, só usa estas classes. O tema light aplica-se com body.theme-light.
export const PLANO_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;800;900&display=swap');
:root {
  --bg:#0E1136;
  --bg-grad-1:#0E1136; --bg-grad-2:#1A1550; --bg-grad-3:#5E2B97;
  --primary:#E91E8B; --primary-light:#F04FA5; --primary-soft:#F585C0;
  --blob-extra:#F5C13D;
  --surface:rgba(255,255,255,.06); --surface-strong:rgba(255,255,255,.11);
  --panel-grad-1:#171A45; --panel-grad-2:#0E1136;
  --text:#FFFFFF; --text-body:#DCD8EC; --text-muted:#9A93B8;
  --cta:#25D366;
  --font-heading:'Montserrat'; --font-body:'Montserrat';
  --radius:18px;
  --border:color-mix(in srgb, var(--primary-light) 25%, transparent);
  --border-strong:color-mix(in srgb, var(--primary-light) 60%, transparent);
  --tint:color-mix(in srgb, var(--primary-light) 15%, transparent);
  --tint-soft:color-mix(in srgb, var(--primary) 12%, transparent);
}
/* Tema light da marca, fundo claro, rosa mantém-se */
body.theme-light {
  --bg:#faf7fb;
  --bg-grad-1:#faf7fb; --bg-grad-2:#f6e9f3; --bg-grad-3:#efdcec;
  --surface:rgba(255,255,255,.85); --surface-strong:#ffffff;
  --panel-grad-1:#ffffff; --panel-grad-2:#faf0f7;
  --text:#2a1230; --text-body:#5a4a58; --text-muted:#8a7d88;
}
* { margin:0; padding:0; box-sizing:border-box; }
html { scroll-behavior:smooth; scroll-snap-type:y mandatory; }
body { font-family:var(--font-body),system-ui,sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; }
h1,h2,h3,h4 { font-family:var(--font-heading),system-ui,sans-serif; }
.slide { min-height:100vh; width:100%; display:flex; flex-direction:column; scroll-snap-align:start; position:relative; overflow:hidden; }
.slide::before { content:''; position:absolute; top:0; left:0; right:0; height:3px; background:linear-gradient(90deg,var(--primary),var(--primary-light),var(--primary-soft),var(--primary-light),var(--primary)); z-index:10; }
.topbar { padding:20px 60px; display:flex; align-items:center; justify-content:space-between; position:relative; z-index:5; }
.topbar .brand { display:flex; align-items:center; gap:12px; font-weight:700; font-size:13px; letter-spacing:2px; text-transform:uppercase; color:var(--text); }
.topbar .brand .icon { width:36px; height:36px; border-radius:50%; background:linear-gradient(135deg,var(--primary),var(--primary-light)); display:flex; align-items:center; justify-content:center; font-size:16px; color:#fff; }
.topbar .nav-link { font-size:13px; color:var(--text-muted); text-decoration:none; cursor:pointer; transition:color .2s; }
.topbar .nav-link:hover { color:var(--text); }
.slide-body { flex:1; display:flex; align-items:center; padding:0 60px 60px; }
.cover-bg { position:absolute; inset:0; background:linear-gradient(135deg,var(--bg-grad-1) 0%,var(--bg-grad-2) 40%,var(--bg-grad-3) 70%,var(--bg-grad-1) 100%); }
.cover-bg .blob { position:absolute; border-radius:50%; filter:blur(80px); opacity:.4; }
.cover-bg .blob-1 { width:500px; height:500px; background:var(--primary); top:-100px; right:-100px; }
.cover-bg .blob-2 { width:400px; height:400px; background:var(--primary-light); bottom:-100px; left:-100px; }
.cover-bg .blob-3 { width:300px; height:300px; background:var(--blob-extra); bottom:50px; right:200px; opacity:.2; }
.cover-content { position:relative; z-index:2; max-width:900px; }
.cover-content .tag { display:inline-block; font-size:12px; font-weight:600; letter-spacing:3px; text-transform:uppercase; color:var(--primary-light); margin-bottom:24px; }
.cover-content h1 { font-size:clamp(48px,7vw,96px); font-weight:900; line-height:1; margin-bottom:24px; letter-spacing:-2px; }
.cover-content h1 span { color:var(--primary-light); }
.cover-content .subtitle { font-size:clamp(18px,2.5vw,24px); color:var(--text-body); font-weight:300; max-width:600px; line-height:1.5; }
.cover-content .client-name { margin-top:40px; font-size:18px; color:var(--text-muted); font-weight:400; }
.split { display:flex; gap:60px; width:100%; align-items:center; }
.split .left { flex:1; } .split .right { flex:1; }
h2.section-title { font-size:clamp(36px,5vw,64px); font-weight:900; line-height:1.1; margin-bottom:24px; letter-spacing:-1px; }
h2.section-title .accent { color:var(--primary-light); }
.text-body { font-size:17px; line-height:1.7; color:var(--text-body); max-width:560px; }
.text-body strong { color:var(--text); }
.card-grid { display:grid; gap:16px; width:100%; }
.card-grid-2 { grid-template-columns:1fr 1fr; }
.card-grid-3 { grid-template-columns:1fr 1fr 1fr; }
.card-grid-4 { grid-template-columns:1fr 1fr 1fr 1fr; }
.card { background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:28px; transition:all .3s; }
.card:hover { border-color:var(--border-strong); transform:translateY(-2px); }
.card .card-icon { font-size:28px; margin-bottom:16px; }
.card h4 { font-size:17px; font-weight:700; margin-bottom:8px; }
.card p { font-size:14px; color:var(--text-muted); line-height:1.5; }
.number-card { background:linear-gradient(135deg,var(--tint-soft),var(--surface-strong)); border:1px solid var(--border); border-radius:var(--radius); padding:32px; text-align:center; }
.number-card .num { font-size:56px; font-weight:900; color:var(--primary-light); line-height:1; font-family:var(--font-heading),sans-serif; }
.number-card .num-label { font-size:14px; color:var(--text-muted); margin-top:8px; }
.check-list { list-style:none; }
.check-list li { display:flex; align-items:flex-start; gap:12px; padding:10px 0; font-size:16px; color:var(--text-body); line-height:1.5; }
.check-list li .check { color:var(--primary-light); font-size:18px; margin-top:2px; flex-shrink:0; }
.step-row { display:flex; gap:20px; width:100%; }
.step-card { flex:1; background:var(--surface-strong); border:1px solid var(--border); border-radius:var(--radius); padding:32px 24px; }
.step-card .step-num { font-size:48px; font-weight:900; color:var(--primary); line-height:1; margin-bottom:16px; font-family:var(--font-heading),sans-serif; }
.step-card h4 { font-size:17px; font-weight:700; margin-bottom:10px; }
.step-card p { font-size:14px; color:var(--text-muted); line-height:1.5; }
.hero-panel { background:linear-gradient(135deg,var(--panel-grad-1),var(--panel-grad-2)); border-radius:20px; padding:60px; width:100%; text-align:center; }
.hero-panel h2 { font-size:clamp(28px,4vw,48px); font-weight:900; font-style:italic; margin-bottom:20px; letter-spacing:-1px; }
.hero-panel p { font-size:18px; color:var(--text-body); max-width:700px; margin:0 auto; line-height:1.6; }
.pricing-row { display:flex; gap:20px; width:100%; }
.pricing-card { background:var(--surface-strong); border:2px solid var(--border); border-radius:20px; padding:36px; flex:1; display:flex; flex-direction:column; }
.pricing-card.featured { border-color:var(--primary-light); }
.pricing-card .plan-name { font-size:12px; font-weight:700; letter-spacing:3px; text-transform:uppercase; color:var(--primary-light); margin-bottom:12px; }
.pricing-card .plan-title { font-size:22px; font-weight:800; margin-bottom:16px; letter-spacing:-0.5px; }
.pricing-card .price { font-size:36px; font-weight:900; margin-top:auto; padding-top:24px; }
.pricing-card .price span { font-size:16px; font-weight:400; color:var(--text-muted); }
.combo-card { background:linear-gradient(135deg,var(--tint),var(--surface-strong)); border:2px solid var(--primary-light); border-radius:20px; padding:48px; position:relative; overflow:hidden; }
.combo-card::after { content:'RECOMENDADO'; position:absolute; top:20px; right:-35px; background:var(--primary-light); color:#fff; font-size:11px; font-weight:800; letter-spacing:2px; padding:6px 40px; transform:rotate(45deg); }
.compare-table { width:100%; border-collapse:collapse; max-width:1000px; }
.compare-table th, .compare-table td { text-align:left; padding:14px 18px; font-size:15px; border-bottom:1px solid var(--border); }
.compare-table th { font-size:12px; letter-spacing:2px; text-transform:uppercase; color:var(--text-muted); font-weight:700; }
.compare-table .old { color:var(--text-muted); text-decoration:line-through; white-space:nowrap; }
.compare-table .new { color:var(--primary-light); font-weight:700; white-space:nowrap; }
.compare-table tr.total td { font-size:18px; font-weight:900; border-bottom:none; padding-top:20px; }
.compare-table tr.total .new { font-size:24px; }
.flow-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:center; }
.flow-step { background:var(--tint); border:1px solid var(--border); border-radius:12px; padding:14px 20px; font-size:13px; font-weight:600; text-align:center; min-width:120px; }
.flow-arrow { color:var(--primary); font-size:20px; }
.cta-bg { position:absolute; inset:0; background:linear-gradient(135deg,var(--bg-grad-1) 0%,var(--bg-grad-2) 50%,var(--bg-grad-3) 100%); }
.cta-bg .blob { position:absolute; border-radius:50%; filter:blur(100px); opacity:.3; }
.cta-bg .blob-1 { width:600px; height:600px; background:var(--primary); bottom:-200px; left:-100px; }
.cta-bg .blob-2 { width:500px; height:500px; background:var(--blob-extra); top:-150px; right:-100px; opacity:.15; }
.btn-cta { display:inline-flex; align-items:center; gap:10px; background:var(--cta); color:#fff; padding:16px 32px; border-radius:12px; font-size:17px; font-weight:700; text-decoration:none; transition:all .3s; margin-top:32px; }
.btn-cta:hover { filter:brightness(1.08); transform:translateY(-2px); }
.badge-eco { display:inline-block; background:var(--tint); border:1px solid var(--border-strong); color:var(--primary-soft); font-size:12px; font-weight:600; padding:4px 12px; border-radius:20px; letter-spacing:1px; text-transform:uppercase; margin-bottom:16px; }
.included-grid { display:grid; grid-template-columns:1fr 1fr 1fr; gap:20px; max-width:900px; margin:0 auto; }
.included-item { background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:28px; text-align:center; }
.included-item .inc-icon { font-size:32px; margin-bottom:12px; }
.included-item h4 { font-size:16px; font-weight:700; margin-bottom:8px; }
.included-item p { font-size:13px; color:var(--text-muted); line-height:1.5; }
body.theme-light .card,
body.theme-light .pricing-card,
body.theme-light .step-card,
body.theme-light .included-item,
body.theme-light .number-card { box-shadow:0 4px 24px rgba(0,0,0,.06); }
body.theme-light .cover-bg .blob,
body.theme-light .cta-bg .blob { opacity:.15; }
body.theme-light .cover-bg .blob-3,
body.theme-light .cta-bg .blob-2 { opacity:.1; }
.deck-counter { position:fixed; bottom:20px; right:28px; z-index:100; font-size:13px; font-weight:600; color:var(--text-muted); background:var(--surface); border:1px solid var(--border); border-radius:20px; padding:6px 14px; }
.deck-progress { position:fixed; bottom:0; left:0; height:3px; background:var(--primary-light); z-index:100; transition:width .3s; }
.deck-hint { position:fixed; bottom:20px; left:28px; z-index:100; font-size:12px; color:var(--text-muted); opacity:.7; }
@media print {
  .deck-counter, .deck-progress, .deck-hint { display:none !important; }
  .slide { page-break-after:always; min-height:100vh; }
}
@media (max-width:900px) {
  .slide-body { padding:0 24px 40px; }
  .topbar { padding:16px 24px; }
  .split { flex-direction:column; gap:32px; }
  .card-grid-3, .card-grid-4 { grid-template-columns:1fr 1fr; }
  .step-row, .pricing-row { flex-direction:column; }
  .hero-panel { padding:40px 24px; }
  .included-grid { grid-template-columns:1fr; }
}
@media (max-width:600px) {
  .card-grid-2, .card-grid-3, .card-grid-4 { grid-template-columns:1fr; }
}
/* ── Extras do PLANO DE TRABALHO (não existem na proposta) ────────────── */
/* Pastilha de estado de um item do diagnóstico */
.pill { display:inline-block; font-size:11px; font-weight:800; letter-spacing:1.5px; text-transform:uppercase; padding:4px 12px; border-radius:20px; }
.pill-bom { background:rgba(16,185,129,.18); color:#34D399; border:1px solid rgba(52,211,153,.45); }
.pill-melhorar { background:rgba(245,193,61,.18); color:#F5C13D; border:1px solid rgba(245,193,61,.45); }
.pill-inexistente { background:rgba(233,30,139,.18); color:var(--primary-light); border:1px solid var(--border-strong); }
.pill-na { background:rgba(154,147,184,.15); color:var(--text-muted); border:1px solid var(--border); }
/* Linha de diagnóstico: item + estado + nota */
.diag-list { list-style:none; width:100%; max-width:900px; }
.diag-list li { display:flex; align-items:flex-start; gap:14px; padding:12px 0; border-bottom:1px solid var(--border); }
.diag-list li .diag-main { flex:1; }
.diag-list li h4 { font-size:15px; font-weight:700; margin-bottom:4px; }
.diag-list li p { font-size:14px; color:var(--text-muted); line-height:1.5; }
/* Fase do plano de ação */
.phase-title { font-size:13px; font-weight:800; letter-spacing:2px; text-transform:uppercase; color:var(--primary-light); margin-bottom:14px; }
.task-list { list-style:none; }
.task-list li { display:flex; align-items:flex-start; gap:12px; padding:9px 0; font-size:15px; color:var(--text-body); line-height:1.5; }
.task-list li .box { width:16px; height:16px; border:2px solid var(--primary-light); border-radius:4px; flex-shrink:0; margin-top:3px; }
.task-list li .owner { font-size:11px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:var(--text-muted); white-space:nowrap; margin-left:auto; }
/* Big Idea em destaque */
.bigidea { background:linear-gradient(135deg,var(--tint),var(--surface-strong)); border:2px solid var(--primary-light); border-radius:20px; padding:44px; text-align:center; }
.bigidea .label { font-size:12px; font-weight:800; letter-spacing:3px; text-transform:uppercase; color:var(--primary-light); margin-bottom:14px; }
.bigidea h3 { font-size:clamp(26px,4vw,42px); font-weight:900; line-height:1.15; letter-spacing:-1px; margin-bottom:16px; }
.bigidea p { font-size:17px; color:var(--text-body); line-height:1.6; max-width:700px; margin:0 auto; }
/* Perguntas do público */
.q-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; width:100%; }
.q-item { background:var(--surface); border:1px solid var(--border); border-left:3px solid var(--primary); border-radius:12px; padding:16px 20px; font-size:15px; color:var(--text-body); line-height:1.45; }
/* Escala 1 a 5 do perfil da cliente */
.scale-row { display:flex; align-items:center; gap:14px; padding:12px 0; }
.scale-row .scale-label { font-size:15px; font-weight:600; min-width:220px; }
.scale-dots { display:flex; gap:6px; }
.scale-dots i { width:14px; height:14px; border-radius:50%; background:var(--surface-strong); border:1px solid var(--border); display:block; }
.scale-dots i.on { background:var(--primary-light); border-color:var(--primary-light); }
@media (max-width:900px) {
  .q-grid { grid-template-columns:1fr; }
  .scale-row { flex-direction:column; align-items:flex-start; gap:8px; }
  .scale-row .scale-label { min-width:0; }
}
`;

export const DECK_JS = `
const slides = [...document.querySelectorAll('.slide')];
const counter = document.querySelector('.deck-counter');
const progress = document.querySelector('.deck-progress');
let cur = 0;
function go(n){ cur = Math.max(0, Math.min(slides.length-1, n)); slides[cur].scrollIntoView({behavior:'smooth'}); }
document.addEventListener('keydown', e => {
  if (['ArrowRight',' ','PageDown','ArrowDown'].includes(e.key)) { e.preventDefault(); go(cur+1); }
  else if (['ArrowLeft','PageUp','ArrowUp'].includes(e.key)) { e.preventDefault(); go(cur-1); }
  else if (e.key.toLowerCase()==='f') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
});
const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (en.isIntersecting) {
    cur = slides.indexOf(en.target);
    counter.textContent = (cur+1) + ' / ' + slides.length;
    progress.style.width = (((cur+1)/slides.length)*100) + '%';
  }
}), { threshold:.5 });
slides.forEach(s => io.observe(s));
counter.textContent = '1 / ' + slides.length;
`;
