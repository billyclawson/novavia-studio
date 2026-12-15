(() => {
  const one = (s, base=document) => base.querySelector(s);
  const all = (s, base=document) => Array.from(base.querySelectorAll(s));
  const menu = one('nav.menu');
  const toggle = one('#menu-toggle');
  function setMenu(open) {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) {
      setMenu(false);
      toggle.focus();
    }
  });
  function swipe(target, onChange) {
    let start;
    target.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    target.addEventListener('touchend', e => {
      if (!start || e.touches.length) return;
      const end=e.changedTouches[0], dx=end.clientX-start.clientX, dy=end.clientY-start.clientY;
      start=null;
      if (Math.abs(dx) > Math.max(60, Math.abs(dy)*1.8)) onChange(dx<0 ? 1 : -1);
    }, {passive:true});
  }

  const stage=one('.feature');
  if (stage) {
    const slides=all('.slide',stage), track=all('[data-go]',stage);
    let active=0;
    function show(index) {
      active=(index+slides.length)%slides.length;
      stage.dataset.app=slides[active].dataset.slide;
      stage.dispatchEvent(new Event('slidechange'));
      slides.forEach((slide,i) => {
        slide.inert=i!==active;
        slide.setAttribute('aria-hidden',String(i!==active));
        slide.classList.toggle('selected',i===active);
      });
      track.forEach((el,i)=>el.setAttribute('aria-pressed',String(active===i)));
      one('.number',stage).textContent='0'+(active+1);
      one('.sr-current',stage).textContent=slides[active].querySelector('h2').textContent+' featured';
    }
    all('[data-shift]',stage).forEach(btn=>btn.addEventListener('click',()=>show(active+Number(btn.dataset.shift))));
    track.forEach((btn,i)=>btn.addEventListener('click',()=>show(i)));
    stage.addEventListener('keydown',e=>{
      if (['ArrowLeft','ArrowRight'].includes(e.key)){
        if(e.target.closest('.slide')) one('.forward',stage).focus({preventScroll:true});
        show(active+(e.key==='ArrowRight'?1:-1));
      }
    });
    swipe(stage,dir=>show(active+dir));
    if(new URLSearchParams(location.search).get('app')==='rollcase')show(1);
  }

  const walk=one('.workflow');
  if(walk){
    const steps=all('[data-step]',walk), displays=all('.demo-screen',walk);
    let selected=0;
    function selectStep(value){
      selected=(value+steps.length)%steps.length;
      steps.forEach((button,i)=>{
        button.setAttribute('aria-pressed',String(i===selected));
        displays[i].hidden=i!==selected;
      });
    }
    steps.forEach((button,i)=>{
      button.addEventListener('click',()=>selectStep(i));
      button.addEventListener('keydown',event=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
        event.preventDefault();
        selectStep(i+(['ArrowUp','ArrowLeft'].includes(event.key)?-1:1));
        steps[selected].focus({preventScroll:true});
      });
    });
    swipe(one('.walk-visual',walk),dir=>selectStep(selected+dir));
  }

  const viewer=one('#viewer');
  if (!viewer) return;
  const data=JSON.parse(one('#screens').textContent);
  const image=one('img',viewer), description=one('.description',viewer);
  let group, pos;
  function select(delta) {
    const set=data[group];
    pos=(pos+delta+set.length)%set.length;
    const [url,title,alt]=set[pos];
    image.src=url;
    image.alt=alt;
    description.textContent=title;
    one('.count',viewer).textContent=(pos+1)+' / '+set.length;
    one('.caption-app',viewer).textContent=group;
    one('.attribution',viewer).hidden=group!=='HK3D';
  }
  function close(){viewer.close()}
  all('[data-gallery]').forEach(button=>button.addEventListener('click',e=>{
    if(!viewer.showModal||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    group=button.dataset.gallery;
    pos=Number(button.dataset.index||0);
    select(0);
    one('.film')?.pause();
    viewer.showModal();
    document.documentElement.classList.add('viewing');
  }));
  viewer.addEventListener('close',()=>document.documentElement.classList.remove('viewing'));
  one('.dismiss',viewer).addEventListener('click',close);
  viewer.addEventListener('click',e=>{if(e.target===viewer||e.target.matches('.screen-area'))close()});
  all('[data-turn]',viewer).forEach(btn=>btn.addEventListener('click',()=>select(Number(btn.dataset.turn))));
  viewer.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft')select(-1);
    if(e.key==='ArrowRight')select(1);
  });
  swipe(one('.screen-area',viewer),select);
})();

(() => {
  const one=(s,p=document)=>p.querySelector(s), all=(s,p=document)=>[...p.querySelectorAll(s)];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const demo=one('.comparison');
  if (demo) {
    const buttons=all('button',demo), screens=all('.device',demo);
    function setMode(index) {
      demo.dataset.mode=buttons[index].dataset.mode;
      one('.mode-caption',demo).textContent=index?'Cover screen · Two columns':'Gear collection · Three columns';
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      screens.forEach((s,i)=>{s.inert=i!==index;s.setAttribute('aria-hidden',String(i!==index))});
    }
    buttons.forEach((btn,i)=>btn.addEventListener('click',()=>setMode(i)));
    one('.switch',demo).addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const index=demo.dataset.mode==='wide'?1:0;
      buttons[index].focus({preventScroll:true});
      setMode(index);
    });
    setMode(0);
  }
  const theatre=one('#theatre');
  if(!theatre)return;
  const films=JSON.parse(one('#films').textContent);
  const hero=one('.hero-video'), cover=one('.feature'), control=one('.motion');
  const player=one('video',theatre), scene=one('.player'), main=one('.film');
  const viewer=one('#viewer');
  let index=0, visible=true, manualPause=reduced.matches||navigator.connection?.saveData, current=0;
  const quality=one('.quality',theatre);
  const saveData=Boolean(navigator.connection?.saveData);
  const supports4k=Boolean(player.canPlayType('video/mp4; codecs="avc1.640033"'));
  const inlineQuality=saveData || !supports4k || matchMedia('(max-width: 700px)').matches ? 'hd' : 'uhd';
  quality.value=saveData || !supports4k ? 'hd' : 'uhd';
  quality.options[0].disabled=!supports4k;
  function assign(video,i,tier=inlineQuality){
    const file=films[i];
    video.dataset.clipId=i;
    video.dataset.tier=tier;
    video.setAttribute('aria-label',file.name+' · silent film from HK3D');
    if(video.getAttribute('poster')!==file.poster)video.poster=file.poster;
    if(video.getAttribute('src')!==file[tier])video.src=file[tier];
  }
  for(const video of [hero,main,player].filter(Boolean)){
    if(video!==player)assign(video,Number(video.dataset.clipId));
    video.addEventListener('error',()=>{
      if(video.dataset.tier!=='uhd'||!video.error)return;
      const i=Number(video.dataset.clipId);
      if(video===player)quality.value='hd';
      assign(video,i,'hd');
      if(video===hero)updateHero();
      else if(video===main||theatre.open)safePlay(video);
    });
  }
  const safePlay=v=>v.play().catch(()=>{
    if(v!==hero){v.controls=true;return}
    if(v.paused){control.classList.add('paused');control.setAttribute('aria-label','Play background film')}
  });
  function updateHero(){
    if(!hero)return;
    if(!visible||manualPause||document.hidden||cover.dataset.app!=='hk3d'||theatre.open||viewer?.open||!main.paused)hero.pause();
    else safePlay(hero);
  }
  if(hero){
    const motion=()=>{
      control.setAttribute('aria-label',hero.paused?'Play background film':'Pause background film');
      control.classList.toggle('paused',hero.paused);
    };
    hero.addEventListener('play',motion);
    hero.addEventListener('pause',motion);
    control.insertAdjacentHTML('beforeend',one('.watch .play').outerHTML);
    control.addEventListener('click',()=>{manualPause=!hero.paused;if(!manualPause)main.pause();updateHero()});
    const swap=one('.switch-film');
    swap.addEventListener('click',()=>{
      index=1-index;
      assign(hero,index);
      one('span',swap).textContent=films[index].name;
      const a=one('.intro [data-watch]');
      a.dataset.watch=index;
      a.href=films[index].uhd;
      manualPause=false;
      main.pause();
      updateHero();
    });
    document.addEventListener('visibilitychange',updateHero);
    reduced.addEventListener('change',e=>{if(e.matches){manualPause=true;updateHero()}});
    cover.addEventListener('slidechange',updateHero);
    if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;updateHero()},{threshold:.15}).observe(cover);
    if(viewer)new MutationObserver(updateHero).observe(viewer,{attributes:true,attributeFilter:['open']});
    main.addEventListener('play',updateHero);
    main.addEventListener('pause',updateHero);
    motion();
    updateHero();
  }
  if(scene){
    const buttons=all('[data-clip]',scene);
    buttons.forEach((btn,i)=>btn.addEventListener('click',()=>{
      if(current!==i)assign(main,i);
      current=i;
      buttons.forEach((other,j)=>other.setAttribute('aria-pressed',String(i===j)));
      const a=one('[data-watch]',scene);
      a.dataset.watch=i;
      a.href=films[i].uhd;
      safePlay(main);
    }));
  }
  const tabs=all('[data-showfilm]',theatre);
  // Wait until the new file has a seekable range, even on a simple local server.
  let resumeAt=null;
  function restoreTime(){
    if(resumeAt===null || player.readyState<2)return;
    for(let r=0;r<player.seekable.length;r++){
      if(player.seekable.start(r)<=resumeAt && player.seekable.end(r)>=resumeAt){
        const at=resumeAt;
        resumeAt=null;
        player.currentTime=at;
        return;
      }
    }
  }
  for(const event of ['loadeddata','canplay','progress','canplaythrough'])player.addEventListener(event,restoreTime);
  function openClip(i){
    resumeAt=null;
    main.pause();
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    assign(player,i,quality.value);
    if(player.readyState)player.currentTime=0;
    safePlay(player);
    updateHero();
  }
  all('[data-watch]').forEach(a=>a.addEventListener('click',e=>{
    if(!theatre.showModal||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
    e.preventDefault();
    theatre.showModal();
    document.documentElement.classList.add('viewing');
    openClip(Number(a.dataset.watch));
  }));
  quality.addEventListener('change',()=>{
    const playing=!player.paused;
    resumeAt=player.ended?null:(resumeAt??player.currentTime);
    assign(player,Number(player.dataset.clipId),quality.value);
    if(playing)safePlay(player);
  });
  tabs.forEach((b,i)=>b.addEventListener('click',()=>openClip(i)));
  one('.exit-film').addEventListener('click',()=>theatre.close());
  theatre.addEventListener('click',e=>{if(e.target===theatre||e.target.matches('.screen-area'))theatre.close()});
  theatre.addEventListener('close',()=>{
    resumeAt=null;
    player.pause();
    document.documentElement.classList.remove('viewing');
    updateHero();
  });
})();
