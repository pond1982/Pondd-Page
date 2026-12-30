(() => {
  'use strict';
  document.documentElement.classList.remove('no-js');
  const $ = id => document.getElementById(id);
  const tracks = window.ORBIT_ALBUM;
  const audio = $('audio'), monitor = $('monitor'), liner = $('liner');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const pad = n => String(n).padStart(2,'0');
  const clamp = (n, lo, hi) => Math.min(hi,Math.max(lo,n));
  const elapsed = (s, wide=false) => {
    s = Math.max(0,Math.floor(s||0));
    return (wide ? pad(Math.floor(s/60)) : Math.floor(s/60)) + ':' + pad(s%60);
  };
  const iconShapes = {
    keyboard:'<rect x="1" y="5" width="22" height="14" rx="3"/><path d="M5 9h.01M8.5 9h.01M12 9h.01M15.5 9h.01M19 9h.01M5 12h.01M8.5 12h.01M12 12h.01M15.5 12h.01M19 12h.01M8 15.3h8"/>',
    share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.4 15.4 6.5m-6.8 7.1 6.8 3.9"/>',
    repeat:'<path d="m15 1 4 4-4 4M19 5H6a4 4 0 0 0-4 4v3m7 11-4-4 4-4M5 19h13a4 4 0 0 0 4-4v-3" stroke-width="2.75"/>',
    repeat1:'<path d="m15 1 4 4-4 4M19 5H6a4 4 0 0 0-4 4v3m7 11-4-4 4-4M5 19h13a4 4 0 0 0 4-4v-3M10 10l2-1.5v7" stroke-width="2.3"/>',
    prev:'<path fill="currentColor" stroke="none" d="M2 4h3v16H2zm3 8 8-8v16zm8 0 9-8v16z"/>',
    next:'<path fill="currentColor" stroke="none" d="M22 4h-3v16h3zm-3 8-8-8v16zm-8 0-9-8v16z"/>',
    play:'<path d="M6 3.6v16.8L20 12z" fill="currentColor"/>',
    pause:'<path d="M5 3h5v18H5zm9 0h5v18h-5z" stroke="none" fill="currentColor"/>',
    stop:'<rect x="4" y="4" width="16" height="16" rx="1.6" fill="currentColor" stroke="none"/>',
    playPause:'<path class="triangle" d="M4 2v20l15-10z" fill="currentColor" stroke="none"/><path class="pauseBars" d="M23 3h5v18h-5zm8 0h5v18h-5z" fill="currentColor" stroke="none"/>',
    lyrics:'<g fill="currentColor" stroke="none"><rect x="2" y="5" width="3" height="3" rx=".6"/><rect x="2" y="10.5" width="3" height="3" rx=".6"/><rect x="2" y="16" width="3" height="3" rx=".6"/><rect x="8" y="5" width="14" height="3" rx=".6"/><rect x="8" y="10.5" width="14" height="3" rx=".6"/><rect x="8" y="16" width="11" height="3" rx=".6"/></g>',
    cd:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.4"/><path d="M5.7 12a6.3 6.3 0 0 1 6.3-6.3M18.3 12a6.3 6.3 0 0 1-6.3 6.3"/>',
    x:'<path d="m6 6 12 12M6 18 18 6"/>',
    youtube:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M22.5 6a4 4 0 0 0-3-2C15 3.4 9 3.4 4.5 4a4 4 0 0 0-3 2C.7 9 .7 15 1.5 18a4 4 0 0 0 3 2c4.5.6 10.5.6 15 0a4 4 0 0 0 3-2c.8-3 .8-9 0-12ZM10 8v8l6-4z"/>'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 '+(name==='playPause'?'40':'24')+' 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85">'+iconShapes[name]+'</svg>';
  document.querySelectorAll('[data-icon]').forEach(s=>s.outerHTML=icon(s.dataset.icon));
  const masks=[63,6,91,79,102,109,125,7,127,111];
  const segments=[
    'M3 4 7 0H37L41 4 37 8H7Z','M42 5 46 9V32L42 36 38 32V9Z',
    'M42 39 46 43V66L42 70 38 66V43Z','M3 71 7 67H37L41 71 37 75H7Z',
    'M4 39 8 43V66L4 70 0 66V43Z','M4 5 8 9V32L4 36 0 32V9Z','M4 37.5 8 33.5H38L42 37.5 38 41.5H8Z'
  ];
  function digits(id,str){
    const target=$(id);
    if(target.dataset.value===str)return;
    target.dataset.value=str;
    target.innerHTML=[...str].map(c=>c===':'?'<svg viewBox="0 0 10 75"><rect x="1" y="20" width="9" height="9" rx="1"/><rect x="1" y="46" width="9" height="9" rx="1"/></svg>':'<svg viewBox="0 0 46 75">'+segments.map((p,i)=>'<path opacity="'+(masks[+c]&(1<<i)?'1':'.075')+'" d="'+p+'"/>').join('')+'</svg>').join('');
  }
  const state={index:0,film:false,repeat:0,captions:true,follow:true,src:'',serial:0,requested:false,position:0,level:.75};
  const track=()=>tracks[state.index];
  const time=()=>!state.film && state.src && audio.readyState>=1 ? audio.currentTime : state.position;
  const isPlaying=()=>state.film ? filmPlaying : !audio.paused && !audio.ended;
  const watchUrl=()=> 'https://www.youtube.com/watch?v='+track().id;
  const setText=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
  const setPressed=(el,v)=>el.setAttribute('aria-pressed',String(v));
  const show=(el,yes)=>el.hidden=!yes;
  let flash='',flashTimer, toastTimer, activeLine=-1, lyricRows=[], pendingSeek=null;
  let dragging=false, previousStatus='';
  let youtubeAPI, player, filmReady=false, filmPlaying=false, filmClock, readyTimer, visibility;
  function notify(s){
    clearTimeout(toastTimer);setText('toast',s);show($('toast'),true);
    toastTimer=setTimeout(()=>show($('toast'),false),2200);
  }
  function announce(s){
    clearTimeout(flashTimer);flash=s;redrawLine();
    flashTimer=setTimeout(()=>{flash='';redrawLine()},1150);
  }
  function fitText(){
    const txt=$('lcdLine'), parent=$('lcdTitle');
    if(!parent.clientWidth)return;
    const w=txt.scrollWidth;
    const f=Math.min(1,(parent.clientWidth-3)/Math.max(1,w));
    txt.style.transform='scale('+f+')';
  }
  function redrawLine(){
    const txt=flash || ((isPlaying()||time()>0) && state.captions && activeLine>=0 ? track().cues[activeLine][2] : track().short);
    if($('lcdLine').textContent!==txt){ setText('lcdLine',txt);fitText() }
  }
  function centerLine(){
    const row=lyricRows[activeLine];
    if(row && state.follow && liner.open){
      const box=$('lines');
      box.scrollTo({top:row.offsetTop-box.clientHeight*.39,behavior:reduced.matches?'instant':'smooth'});
    }
  }
  function setActiveLine(index){
    if(index===activeLine)return;
    lyricRows[activeLine]?.removeAttribute('aria-current');
    activeLine=index;
    lyricRows[activeLine]?.setAttribute('aria-current','true');
    centerLine();
  }
  function tick(){
    const sec=Math.max(0,time()||0), t=track();
    if(!dragging){
      $('seek').value=sec;
      $('seek').setAttribute('aria-valuetext',elapsed(sec)+' จาก '+elapsed(Math.round(t.length)));
      $('deck').style.setProperty('--played',Math.min(100,sec/t.length*100)+'%');
    }
    digits('timer',elapsed(sec,true));
    setText('lineTime',elapsed(sec));
    setActiveLine(t.cues.findIndex(([start,end])=>sec>=start && sec<end));
    redrawLine();
  }
  function updateStatus(){
    const play=isPlaying(), sec=time();
    const status=play?'PLAY':(sec>.05||state.requested?'PAUSE':'STOP');
    document.body.classList.toggle('playing',play);
    document.body.classList.toggle('stopped',status==='STOP');
    if(previousStatus!==status){
      previousStatus=status;
      setText('state',status);
      $('indicator').innerHTML=icon(status.toLowerCase());
      $('linePlay').innerHTML=icon(play?'pause':'play');
      $('play').setAttribute('aria-label',play?'พักเพลง':'เล่นเพลง');
      $('disc').setAttribute('aria-label',play?'กดแผ่นซีดีเพื่อพัก':'กดแผ่นซีดีเพื่อเล่น');
    }
    if('mediaSession' in navigator && state.src){
      navigator.mediaSession.playbackState=play?'playing':'paused';
    }
    tick();
  }
  const equalizer='<i></i><i></i><i></i><i></i>';
  const rows=tracks.map((t,i)=>{
    const li=document.createElement('li');li.className='track';
    li.innerHTML='<button class="trackMain" type="button"><span class="ordinal" aria-hidden="true"></span><span class="poster"><img src="art/'+t.slug+'.webp?v=yt1" alt="" width="640" height="360"></span><span class="name"></span><time>'+elapsed(Math.round(t.length))+'</time></button><button class="filmButton" type="button">'+icon('youtube')+'<span>MV</span></button>';
    const name=li.querySelector('.name');
    name.textContent=t.short;
    const small=document.createElement('small');
    small.textContent=i===1?'เสาร์ทุกวัน':t.en;
    name.append(small);
    const main=li.querySelector('.trackMain'), movie=li.querySelector('.filmButton');
    movie.setAttribute('aria-label','ดู MV '+t.title+' จาก YouTube');movie.title='ดู MV • '+t.title;
    main.onclick=()=>{if(i===state.index)toggle();else choose(i,state.film,true,0);if(state.film)focusStage()};
    movie.onclick=()=>{if(i===state.index && state.film)toggle();else choose(i,true,true,i===state.index?time():0);focusStage()};
    $('tracks').append(li);
    return li;
  });
  function renderSelection(){
    const t=track();
    rows.forEach((li,i)=>{
      const active=i===state.index;
      if(active)li.setAttribute('aria-current','true');else li.removeAttribute('aria-current');
      li.querySelector('.ordinal').innerHTML=active?equalizer:pad(i+1);
      li.querySelector('.trackMain').setAttribute('aria-label',(state.film?'เล่น MV ':'เล่นเพลง ')+tracks[i].title);
      setPressed(li.querySelector('.filmButton'),active&&state.film);
    });
    show($('deckWrap'),!state.film);show($('cinema'),state.film);
    setPressed($('watch'),state.film);setPressed($('listen'),!state.film);
    setText('filmKind','MV '+pad(state.index+1));
    setText('filmTitle',t.title);
    $('filmLink').href=watchUrl();
    $('filmLink').setAttribute('aria-label','เปิด '+t.title+' ใน YouTube แท็บใหม่');
    setText('shareLabel',state.film?'แชร์ MV':'แชร์เพลง');
    $('seek').max=t.length;digits('num',pad(state.index+1));
    setText('nowPlaying',(state.film?'MV':'เพลง')+' '+t.title);
    document.title=(state.film?'MV • ':'')+t.title+' — เรื่องในเงา | LOST IN SPACE';
    if(liner.open)renderLyrics();
    updateStatus();fitText();
  }
  function focusStage(){
    const {top,bottom}=$('stage').getBoundingClientRect();
    if(top<0||bottom>innerHeight+4)$('stage').scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
  }


  function unload(){
    ++state.serial;
    state.requested=false;state.src='';pendingSeek=null;
    clearInterval(filmClock);clearTimeout(readyTimer);
    visibility?.disconnect();visibility=null;
    filmReady=filmPlaying=false;
    player?.destroy();player=null;
    monitor.replaceChildren();
    audio.pause();
    if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load()}
    if('mediaSession' in navigator)navigator.mediaSession.playbackState='none';
    show($('error'),false);
  }
  function playbackError(message){
    state.requested=false;filmPlaying=false;
    clearInterval(filmClock);clearTimeout(readyTimer);
    updateStatus();
    const box=$('error');box.textContent=message+' ';
    const retry=document.createElement('button');retry.type='button';retry.textContent='ลองอีกครั้ง';
    retry.onclick=()=>choose(state.index,state.film,true,time());
    box.append(retry);
    if(state.film){
      if(time()>1){
        const restart=document.createElement('button');
        restart.type='button';restart.textContent='เล่นจากต้นเพลง';
        restart.onclick=()=>choose(state.index,true,true);
        box.append(' · ',restart);
      }
      const fallback=document.createElement('a');fallback.target='_blank';fallback.rel='noopener';
      fallback.href=watchUrl()+'&t='+Math.floor(time())+'s';
      fallback.textContent='เปิดใน YouTube ↗';box.append(' · ',fallback);
    }
    show(box,true);
  }
  // Load the API only in MV mode. The iframe works on its own if the script is blocked.
  function loadYouTube(){
    if(window.YT?.Player)return Promise.resolve(window.YT);
    if(!youtubeAPI){
      youtubeAPI=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        window.onYouTubeIframeAPIReady=()=>resolve(window.YT);
        script.onerror=()=>{youtubeAPI=null;script.remove();reject(new Error('YouTube API'))};
        script.src='https://www.youtube.com/iframe_api';
        document.head.append(script);
      });
    }
    return youtubeAPI;
  }
  function syncFilm(){
    if(!filmReady)return;
    const sec=player.getCurrentTime();
    if(Number.isFinite(sec))state.position=clamp(sec,0,track().length);
    const vol=player.isMuted()?0:player.getVolume();
    if(Number.isFinite(vol)&&vol!==Math.round(state.level*100))setLevel(vol/100,false);
    tick();
  }
  function playFilm(){
    if(!filmReady||!state.requested)return;
    visibility?.disconnect();
    // A tap on a track can scroll the player back into view on small screens.
    if(!window.IntersectionObserver){player.playVideo();return}
    const serial=state.serial;
    visibility=new IntersectionObserver(([entry],observer)=>{
      if(serial!==state.serial||observer!==visibility||!state.requested||entry.intersectionRatio<=.5)return;
      observer.disconnect();visibility=null;
      player.playVideo();
    },{threshold:.51});
    visibility.observe(monitor);
  }
  function openFilm(play){
    const serial=state.serial,t=track();
    state.src=t.id;state.requested=play;
    const frame=document.createElement('iframe');
    frame.id='youtube-'+serial;
    frame.title='MV '+t.title+' — เรื่องในเงา (YouTube)';
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen; web-share';
    frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    const url=new URL('https://www.youtube-nocookie.com/embed/'+t.id);
    url.search=new URLSearchParams({enablejsapi:1,origin:location.origin,playsinline:1,controls:1,rel:0,hl:'th'});
    if(state.position>=1)url.searchParams.set('start',Math.floor(state.position));
    frame.src=url.href;
    monitor.style.backgroundImage='url("art/'+t.slug+'.webp?v=yt1")';
    monitor.replaceChildren(frame);
    setSession();
    const live=()=>serial===state.serial;
    const unavailable=()=>{
      if(live()&&!filmReady)playbackError('เชื่อมต่อกับ YouTube ไม่ได้');
    };
    readyTimer=setTimeout(unavailable,15000);
    loadYouTube().then(YT=>{
      if(!live())return;
      player=new YT.Player(frame,{events:{
        onReady:({target})=>{
          if(!live())return;
          clearTimeout(readyTimer);show($('error'),false);
          filmReady=true;
          target.setVolume(Math.round(state.level*100));
          if(pendingSeek!==null){target.seekTo(pendingSeek,true);pendingSeek=null}
          if(state.requested&&!filmPlaying)playFilm();
        },
        onStateChange:({data})=>{
          if(!live())return;
          if(data===YT.PlayerState.PLAYING){
            show($('error'),false);
            filmPlaying=state.requested=true;
            clearInterval(filmClock);filmClock=setInterval(syncFilm,200);
            syncFilm();updateStatus();
          }else if(data===YT.PlayerState.PAUSED||data===YT.PlayerState.ENDED){
            clearInterval(filmClock);
            filmPlaying=state.requested=false;
            syncFilm();updateStatus();
            if(data===YT.PlayerState.ENDED)finished();
          }
        },
        onAutoplayBlocked:()=>{
          if(!live()||filmPlaying)return;
          state.requested=false;updateStatus();notify('แตะปุ่มเล่นบนวิดีโอเพื่อเริ่ม');
        },
        onError:({data})=>{
          if(!live())return;
          playbackError(data===5&&time()>1?'YouTube เล่นช่วงนี้ไม่ได้':'เล่น MV ในหน้านี้ไม่ได้');
        }
      }});
    }).catch(unavailable);
  }
  function setSession(){
    if(!('mediaSession' in navigator) || !window.MediaMetadata)return;
    navigator.mediaSession.metadata=new MediaMetadata({
      title:track().title,artist:'เรื่องในเงา',album:'พันล้านเช้า • LOST IN SPACE',
      artwork:[{src:'art/cover-192.png',sizes:'192x192',type:'image/png'},{src:'art/cover.jpg',sizes:'1000x1000',type:'image/jpeg'}]
    });
  }
  function start(){
    if(!$('error').hidden){choose(state.index,state.film,true,time());return}
    state.requested=true;
    if(state.film){playFilm();return}
    const serial=state.serial;
    if(!state.src){
      state.src=track().slug+'.mp3';
      pendingSeek=state.position;
      setSession();audio.src='media/'+state.src;audio.load();
    }else if(audio.ended)seek(0);
    audio.play().catch(error=>{
      if(serial!==state.serial||error.name==='AbortError')return;
      if(error.name==='NotAllowedError'){
        state.requested=false;updateStatus();notify('กดเล่นอีกครั้งเพื่อเริ่ม');return;
      }
      playbackError('เล่นไฟล์นี้ไม่ได้');
    });
  }
  function pause(){
    state.requested=false;
    if(state.film){
      visibility?.disconnect();visibility=null;
      if(filmReady)player.pauseVideo();
    }else audio.pause();
    updateStatus();
  }
  function toggle(){
    if(isPlaying()||state.requested)pause();else start();
  }
  function stop(){
    if(state.film){choose(state.index,true);return}
    unload();state.position=0;updateStatus();
  }
  function seek(sec){
    const t=clamp(sec,0,track().length-.05);
    state.position=t;
    if(state.film){
      if(filmReady)player.seekTo(t,true);
      else pendingSeek=t;
    }else if(state.src&&audio.readyState>=1){
      pendingSeek=null;
      try{audio.currentTime=t}catch{pendingSeek=t}
    }else pendingSeek=t;
    tick();
  }
  function deepLink(){
    return '#'+(state.film?'video/':'')+track().slug;
  }
  function choose(n,film=false,play=false,sec=0,save=true){
    unload();
    state.index=(n+tracks.length)%tracks.length;state.film=film;
    state.position=clamp(sec,0,track().length-.1);
    activeLine=-1;dragging=false;flash='';clearTimeout(flashTimer);
    renderSelection();
    if(save&&location.hash!==deepLink())history.replaceState(null,'',deepLink());
    if(film)openFilm(play);
    else if(play)start();
  }
  function route(){
    const hash=location.hash.slice(1), film=hash.startsWith('video/');
    const idx=tracks.findIndex(t=>t.slug===(film?hash.slice(6):hash));
    choose(idx<0?0:idx,idx>=0&&film,false,0,false);
  }
  function switchMode(film){
    if(film===state.film){toggle();return}
    const play=isPlaying()||state.requested||!state.src||(state.film&&time()===0);
    choose(state.index,film,play,time());
    focusStage();
  }
  function skip(delta){
    choose(state.index+delta,state.film,true);
  }
  function repeat(){
    state.repeat=(state.repeat+1)%3;
    const text=['NORMAL','REP ALL','REP 1'][state.repeat];
    const th=['เล่นตามลำดับ','วนทั้งอัลบั้ม','วนเพลงเดียว'][state.repeat];
    setText('modeLabel',text);$('repeat').setAttribute('aria-label',th);$('repeat').title=th;
    $('repeat').querySelector('svg').outerHTML=icon(state.repeat===2?'repeat1':'repeat');
    $('repeat').classList.toggle('on',!!state.repeat);
    announce(th);
  }
  function setLevel(value,send=true){
    state.level=clamp(value,0,1);
    if(Math.abs(audio.volume-state.level)>.001)audio.volume=state.level;
    if(audio.muted&&value>0)audio.muted=false;
    if(send&&filmReady){
      player.setVolume(Math.round(state.level*100));
      if(player.isMuted()&&value>0)player.unMute();
    }
    $('volume').value=String(Math.round(state.level*100));
    $('deck').style.setProperty('--vol',$('volume').value+'%');
    $('volume').setAttribute('aria-valuetext',$('volume').value+'%');
  }
  function finished(){
    if(state.repeat===2){seek(0);start()}
    else if(state.index<tracks.length-1||state.repeat===1)skip(1);
    else choose(0,state.film,false);
  }
  const audioLive=()=>!state.film&&!!state.src;
  audio.addEventListener('loadedmetadata',()=>{
    if(!audioLive())return;
    if(pendingSeek!==null){
      const target=pendingSeek;pendingSeek=null;
      if(target>.02)audio.currentTime=Math.min(target,audio.duration-.03);
    }
    updateStatus();
  });
  audio.addEventListener('play',()=>{if(audioLive()){state.requested=true;updateStatus()}});
  audio.addEventListener('timeupdate',()=>{
    if(audioLive()&&audio.readyState>=1&&pendingSeek===null){state.position=audio.currentTime;tick()}
  });
  audio.addEventListener('pause',()=>{
    if(!audioLive()||!audio.paused||audio.readyState<1)return;
    state.requested=false;updateStatus();
  });
  audio.addEventListener('ended',()=>{if(audioLive()&&audio.ended)finished()});
  audio.addEventListener('error',()=>{
    if(audioLive()&&audio.error&&audio.error.code!==1)playbackError('โหลดเพลงไม่ได้');
  });
  $('volume').oninput=e=>{setLevel(+e.target.value/100);announce('VOL  '+$('volume').value)};
  $('seek').oninput=e=>{
    const sec=Number(e.target.value);dragging=true;seek(sec);
    $('deck').style.setProperty('--played',(sec/track().length*100)+'%');
  };
  $('seek').onchange=()=>{dragging=false;tick()};
  $('seek').onblur=()=>{dragging=false};
  $('seek').onpointercancel=()=>{dragging=false};
  $('play').onclick=$('disc').onclick=$('linePlay').onclick=toggle;
  $('filmLink').onclick=$('ytLink').onclick=pause;
  $('stop').onclick=stop;$('repeat').onclick=repeat;
  $('prev').onclick=$('vprev').onclick=()=>skip(-1);
  $('next').onclick=$('vnext').onclick=()=>skip(1);
  $('watch').onclick=()=>switchMode(true);
  $('listen').onclick=()=>switchMode(false);
  $('lcdTitle').onclick=()=>{
    state.captions=!state.captions;setPressed($('lcdTitle'),state.captions);
    announce(state.captions?'แสดงเนื้อร้อง':'แสดงชื่อเพลง');
  };


  function follow(on){
    state.follow=on;
    setPressed($('follow'),on);
    if(on)centerLine();
  }
  function renderLyrics(){
    const t=track();
    setText('linerNumber','TRACK '+pad(state.index+1)+'  /  04');
    setText('linerTitle',t.title);
    $('ytLink').href=watchUrl();
    lyricRows=t.cues.map(([sec,_,line])=>{
      const button=document.createElement('button');
      const stamp=document.createElement('span');
      stamp.textContent=elapsed(sec);button.append(stamp,document.createTextNode(line));
      button.type='button';
      button.onclick=()=>{
        seek(sec+.025);
        if(!isPlaying())start();
        follow(true);
      };
      return button;
    });
    $('lines').replaceChildren(...lyricRows);
    $('lines').scrollTop=0;
    lyricRows[activeLine]?.setAttribute('aria-current','true');
    follow(true);
  }
  function lyrics(){
    if(liner.open){liner.close();return}
    renderLyrics();liner.showModal();
    requestAnimationFrame(centerLine);
  }
  $('lines').addEventListener('wheel',()=>follow(false),{passive:true});
  $('lines').addEventListener('touchmove',()=>follow(false),{passive:true});
  $('follow').onclick=()=>follow(!state.follow);
  $('lyrics').onclick=$('vLyrics').onclick=lyrics;
  document.querySelectorAll('dialog').forEach(d=>{
    d.querySelector('.close').onclick=()=>d.close();
    d.addEventListener('click',e=>{
      if(e.target!==d)return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
    });
  });
  $('key-help').onclick=()=>$('shortcuts').showModal();
  $('share').onclick=async()=>{
    const url=location.origin+location.pathname+deepLink();
    const title=track().title+' — เรื่องในเงา';
    if(navigator.share){
      try{await navigator.share({title,text:title,url});return}
      catch(e){if(e.name==='AbortError')return}
    }
    try{await navigator.clipboard.writeText(url);notify('คัดลอกลิงก์แล้ว')}
    catch{
      $('linkField').value=url;$('copyLink').showModal();$('linkField').select();
    }
  };
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||e.target.matches('input,textarea,iframe,[contenteditable=true]'))return;
    if(document.querySelector('dialog[open]')&&!liner.open)return;
    if(e.code==='Space'&&e.target.matches('button:focus-visible,a:focus-visible'))return;
    let action;
    switch(e.code){
      case 'Space':action=toggle;break;
      case 'ArrowLeft':action=e.shiftKey?()=>skip(-1):()=>seek(time()-10);break;
      case 'ArrowRight':action=e.shiftKey?()=>skip(1):()=>seek(time()+10);break;
      case 'ArrowUp':case 'ArrowDown':action=()=>{setLevel(state.level+(e.code==='ArrowUp'?.05:-.05));announce('VOL  '+$('volume').value)};break;
      case 'KeyR':action=repeat;break;
      case 'KeyV':action=()=>{if(liner.open)liner.close();switchMode(!state.film)};break;
      case 'KeyL':action=lyrics;break;
      case 'Digit1':case 'Digit2':case 'Digit3':case 'Digit4':action=()=>choose(Number(e.code.slice(5))-1,state.film,true);break;
      case 'Slash':if(!liner.open)action=()=>$('shortcuts').showModal();break;
    }
    if(action){e.preventDefault();if(!e.repeat||e.code.startsWith('Arrow'))action()}
  });
  if('mediaSession' in navigator){
    const actions={
      play:start,pause,stop,previoustrack:()=>skip(-1),nexttrack:()=>skip(1),
      seekto:e=>seek(e.seekTime),seekbackward:e=>seek(time()-(e.seekOffset||10)),seekforward:e=>seek(time()+(e.seekOffset||10))
    };
    Object.entries(actions).forEach(([k,fn])=>{try{navigator.mediaSession.setActionHandler(k,fn)}catch{}});
  }
  addEventListener('hashchange',route);
  addEventListener('resize',fitText);
  document.fonts?.ready.then(fitText);
  setLevel(state.level);route();
})();
