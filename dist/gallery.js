"use strict";
(() => {
  const root = document.getElementById('galeria');
  const shots = window.studioShots?.[document.body.dataset.project];
  if (!root || !shots?.length) return;
  const $ = sel => root.querySelector(sel);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const names = {system:'System',engine:'Silnik'};
  const filters = {};
  const view = $('.tour-view'), photo = $('.tour-photo'), rail = $('.tour-rail');
  const dialog = $('dialog'), viewer = $('.tour-viewer');
  let group = shots, index = 0, visible = true;
  const path = file => './shots/' + file;
  const context = item => [item.engine,item.system,'v'+item.version].filter(Boolean).join(' · ');
  function show(next) {
    index = (next+group.length)%group.length;
    const item = group[index];
    if(dialog.open)dialog.scrollTop=0;
    const image = el('img','tour-image');
    image.width=item.w; image.height=item.h; image.alt=item.title+' — '+context(item);
    image.src=path(item.file);
    photo.style.setProperty('--ratio',item.w/item.h);
    view.classList.toggle('upright', item.w<item.h);
    photo.replaceChildren(image);
    $('.tour-info h3').textContent=item.title;
    $('.tour-meta').textContent=context(item);
    $('.tour-number').textContent=(index+1)+' / '+group.length;
    $('.tour-original').href=image.src;
    const note = $('.tour-note');
    note.textContent=item.engine==='Unreal' ? 'W launcherze otwórz „Odkrywaj”.'+(item.system==='Android'?' Ujęcie z emulatora Androida.':'') : '';
    note.hidden=!note.textContent;
    const list=$('.tour-list');
    list.replaceChildren();
    item.points.forEach(([x,y,text],i)=>{
      const pin=el('button','map-pin',String(i+1));
      pin.type='button';
      pin.style.left=x+'%'; pin.style.top=y+'%';
      pin.setAttribute('aria-label',(i+1)+'. '+text);
      const li=el('li',''), label=el('button','tour-label');
      label.append(el('b','',String(i+1)),el('span','',text));
      li.append(label);list.append(li);photo.append(pin);
      function highlight(){
        const active=pin.classList.contains('chosen');
        photo.querySelector('.pin-text')?.remove();
        view.querySelectorAll('.chosen').forEach(node=>node.classList.remove('chosen'));
        if(active)return;
        setPins(true);
        pin.classList.add('chosen');label.classList.add('chosen');
        const tip=el('span','pin-text',text);
        tip.style[x>50?'right':'left']='3%';
        tip.style[y<50?'bottom':'top']='4%';
        tip.onclick=highlight;photo.append(tip);
      }
      pin.onclick=highlight; label.onclick=highlight;
    });
    [...rail.children].forEach((btn,i)=>btn.setAttribute('aria-current',String(i===index)));
    const current=rail.children[index];
    rail.scrollLeft=current.offsetLeft-(rail.clientWidth-current.clientWidth)/2;
    viewer.querySelectorAll('[data-step]').forEach(btn=>btn.disabled=group.length<2);
  }
  function select(){
    group=shots.filter(item=>Object.entries(filters).every(([key,sel])=>!sel.value||item[key]===sel.value));
    rail.replaceChildren();
    group.forEach((item,i)=>{
      const btn=el('button','tour-thumb');
      btn.type='button';
      const img=el('img','');
      img.alt=''; img.loading='lazy'; img.src=path('sm-'+item.file);
      const label=el('span','',item.title);
      label.prepend(el('small','',[item.engine,item.system].filter(Boolean).join(' · ')));
      btn.append(img,label);
      btn.onclick=()=>{
        show(i);
        if(view.getBoundingClientRect().top<0)view.scrollIntoView({block:'start'});
      };
      rail.append(btn);
    });
    show(0);
  }
  for(const key of ['engine','system']){
    const values=[...new Set(shots.map(s=>s[key]))];
    if(values.length<2)continue;
    const label=el('label','',names[key]);
    const sel=el('select','');
    sel.add(new Option(key==='system'?'Oba systemy':'Wszystkie silniki',''));
    values.forEach(v=>sel.add(new Option(v,v)));
    filters[key]=sel;
    label.append(sel); $('.tour-filters').append(label);
    sel.onchange=()=>{
      if(filters.engine&&filters.system){
        const {engine,system}=filters;
        for(const opt of system.options) opt.disabled=!!(engine.value&&opt.value&&!shots.some(s=>s.engine===engine.value&&s.system===opt.value));
        if(system.selectedOptions[0].disabled)system.value='';
      }
      select();
    };
  }
  function setPins(on){
    visible=on; view.classList.toggle('no-pins',!visible);
    $('.tour-toggle').textContent=visible?'Ukryj punkty':'Pokaż punkty';
    $('.tour-toggle').setAttribute('aria-pressed',String(visible));
  }
  $('.tour-toggle').onclick=()=>setPins(!visible);
  viewer.querySelectorAll('[data-step]').forEach(btn=>btn.onclick=()=>show(index+Number(btn.dataset.step)));
  viewer.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));
      if(rail.contains(e.target))rail.children[index].focus({preventScroll:true});
    }
  });
  let start;
  photo.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  photo.addEventListener('touchend',e=>{
    if(!start||e.touches.length)return;
    const end=e.changedTouches[0], dx=end.clientX-start.clientX;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.6)show(index+(dx<0?1:-1));
    start=null;
  });
  const button=$('.tour-expand');
  function open(){
    dialog.append(viewer); dialog.showModal();
    button.textContent='Zamknij ×';button.focus({preventScroll:true});
  }
  button.onclick=()=>dialog.open?dialog.close():open();
  photo.onclick=e=>{if(e.target.tagName==='IMG'&&!dialog.open)open()};
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  dialog.onclose=()=>{
    $('.tour-slot').append(viewer);
    button.textContent='Powiększ ↗'; button.focus({preventScroll:true});
    show(index);
  };
  // Lay out a portable copy of the annotated view at the capture's native resolution.
  const save = $('.tour-save');
  save.onclick=async()=>{
    const item=group[index], image=photo.querySelector('img');
    save.disabled=true;
    try {
      await image.decode();
      const page=document.createElement('canvas'), ctx=page.getContext('2d');
      const portrait=item.h>item.w, pad=40, scale=portrait?Math.max(1,item.w/700):1, side=portrait?590:item.w;
      const font='26px "Segoe UI",sans-serif';
      ctx.font=font;
      const rows=item.points.map(([x,y,text])=>{
        const lines=[''];
        for(const word of text.split(' ')){
          const test=(lines.at(-1)+' '+word).trim();
          if(ctx.measureText(test).width>side-pad*2-56)lines.push(word);
          else lines[lines.length-1]=test;
        }
        return lines;
      });
      const block=168+rows.reduce((sum,row)=>sum+row.length*37+26,0);
      page.width=item.w+(portrait?Math.ceil(side*scale):0);
      page.height=portrait?Math.max(item.h,Math.ceil(block*scale)):item.h+block;
      ctx.fillStyle='#17161c';ctx.fillRect(0,0,page.width,page.height);
      ctx.drawImage(image,0,0);
      ctx.scale(scale,scale);
      const left=(portrait?item.w/scale:0)+pad,top=portrait?Math.max(0,(item.h/scale-block)/2):item.h;
      ctx.fillStyle='#ffa48b';ctx.font='bold 22px "Segoe UI",sans-serif';
      ctx.fillText(document.querySelector('.project-title').textContent.replace(/\.$/,'')+'  ·  '+context(item),left,top+53,side-2*pad);
      ctx.fillStyle='#fff';ctx.font='bold 38px "Segoe UI",sans-serif';
      ctx.fillText(item.title,left,top+112,side-2*pad);
      function dot(x,y,i,r){
        ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
        ctx.fillStyle='#ff997e';ctx.fill();ctx.strokeStyle='#17161c';ctx.lineWidth=4;ctx.stroke();
        ctx.font='bold '+r+'px "Segoe UI",sans-serif';ctx.fillStyle='#17161c';
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),x,y);ctx.restore();
      }
      let lineY=top+171;
      item.points.forEach(([x,y],i)=>{
        dot(item.w*x/100/scale,item.h*y/100/scale,i,Math.max(18,Math.min(item.w,item.h)*.028/scale));
        dot(left+20,lineY-9,i,21);
        ctx.font=font;ctx.fillStyle='#f0ecf2';
        for(const line of rows[i]){ctx.fillText(line,left+56,lineY);lineY+=37}
        lineY+=26;
      });
      const blob=await new Promise(resolve=>page.toBlob(resolve));
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download=item.file.replace('.webp','-v'+item.version+'-opis.png');
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    } catch { save.textContent='Spróbuj ponownie' }
    finally {save.disabled=false}
  };

  const initialSystem=new URLSearchParams(location.search).get('system');
  if(filters.system&&shots.some(s=>s.system===initialSystem))filters.system.value=initialSystem;
  setPins(true);select();
})();
