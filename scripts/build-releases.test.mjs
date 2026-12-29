import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {buildCatalog,parseTag} from './release-catalog.mjs';
import {releaseNotes} from './release-notes.mjs';
const repo='owner/releases',digest='sha256:'+'a'.repeat(64);
function release(tag,names,extra={}){return {tag_name:tag,published_at:'2026-10-23T12:00:00Z',name:tag,...extra,assets:names.map(name=>({name,size:100,state:'uploaded',digest,browser_download_url:`https://github.com/${repo}/releases/download/${tag}/${name}`}))}}
test('Rysownik: puste wydania nie udają gotowych a oficjalne kanały mają ścisłe nazwy',()=>{
 const rows=[
  release('rysownik-android-v0.10.0',['Rysownik-v0.10.0-debug.apk']),
  release('rysownik-windows-v0.10.0',['Rysownik-v0.10.0-Windows-x64.zip'],{prerelease:true}),
  release('rysownik-android-v0.9.0',['Rysownik-v0.9.0.apk']),
  release('rysownik-windows-v0.9.0',['Rysownik-v0.9.0-Windows-x64.zip'])
 ];
 const versions=buildCatalog(rows,{},repo).releases.rysownik.versions;
 assert.deepEqual(versions.map(x=>x.channel).sort(),['android','windows']);
 assert.ok(versions.every(x=>x.version==='v0.9.0'&&x.files[0].sha256==='a'.repeat(64)));
 assert.deepEqual(buildCatalog(rows.slice(0,2),{},repo).releases.rysownik.versions,[]);
});
test('Rysownik: strona i karta jawnie informują o testowej wersji',async()=>{
 const home=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 const page=await readFile(new URL('../dist/rysownik.html',import.meta.url),'utf8');
 assert.match(home,/"id":\s*"rysownik"/);
 assert.match(home,/"status":\s*"Wczesna wersja"/);
 assert.match(page,/data-project="rysownik"/);
 assert.match(page,/Wczesna wersja Rysownika/);
 assert.match(page,/\.rys-native/);assert.match(page,/\.rysownik/);
 assert.match(page,/id="latest-downloads"/);assert.match(page,/id="download-list"/);
});
test('Enchant Audio: tylko kanał Android ze ścisłą nazwą paczki, strona i karta istnieją',async()=>{
 const rows=[
  release('enchant-audio-android-v1.0.0',['Enchant-Audio-v1.0.0.apk']),
  release('enchant-audio-android-v9.0.0',['Enchant-Audio-v9.0.0-debug.apk']),
  release('enchant-audio-windows-v1.0.0',['Enchant-Audio-v1.0.0-Windows-x64.zip'])
 ];
 const versions=buildCatalog(rows,{},repo).releases['enchant-audio'].versions;
 assert.deepEqual(versions.map(x=>[x.channel,x.version,x.files[0].name]),[['android','v1.0.0','Enchant-Audio-v1.0.0.apk']]);
 assert.equal(parseTag('enchant-audio-windows-v1.0.0'),null);
 const home=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 const page=await readFile(new URL('../dist/enchant-audio.html',import.meta.url),'utf8');
 assert.match(home,/"id":\s*"enchant-audio"/);
 assert.match(page,/data-project="enchant-audio"/);
 assert.match(page,/id="latest-downloads"/);assert.match(page,/id="download-list"/);
});
test('Miernik Baterii: tylko kanał Android ze ścisłą nazwą paczki, strona i karta istnieją',async()=>{
 const rows=[
  release('miernik-baterii-android-v1.0.0',['Miernik-Baterii-v1.0.0.apk']),
  release('miernik-baterii-android-v9.0.0',['Miernik-Baterii-v9.0.0-debug.apk']),
  release('miernik-baterii-windows-v1.0.0',['Miernik-Baterii-v1.0.0-Windows-x64.zip'])
 ];
 const versions=buildCatalog(rows,{},repo).releases['miernik-baterii'].versions;
 assert.deepEqual(versions.map(x=>[x.channel,x.version,x.files[0].name]),[['android','v1.0.0','Miernik-Baterii-v1.0.0.apk']]);
 assert.equal(parseTag('miernik-baterii-windows-v1.0.0'),null);
 const home=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 const page=await readFile(new URL('../dist/miernik-baterii.html',import.meta.url),'utf8');
 assert.match(home,/"id":\s*"miernik-baterii"/);
 assert.match(page,/data-project="miernik-baterii"/);
 assert.match(page,/id="latest-downloads"/);assert.match(page,/id="download-list"/);
});
test('launcher: osobne zweryfikowane wydania Android i Windows',()=>{
 const rows=[
  release('zeroskilla-launcher-android-v0.2.1',['ZeroSkilla-Dev-Studio-Launcher-v0.2.1.apk']),
  release('zeroskilla-launcher-windows-v0.2.1',['ZeroSkilla-Dev-Studio-Launcher-v0.2.1-Windows-x64.zip']),
  release('zeroskilla-launcher-android-v9.0.0',['ZeroSkilla-Dev-Studio-Launcher-v9.0.0-debug.apk'])
 ];
 const versions=buildCatalog(rows,{},repo).releases['zeroskilla-launcher'].versions;
 assert.deepEqual(versions.map(x=>x.channel).sort(),['android','windows']);
 assert.ok(versions.every(x=>x.version==='v0.2.1'&&x.files[0].sha256==='a'.repeat(64)));
});
test('Rift Android 2.32.4 has a cache-separated URL after verifying the canonical asset',()=>{
 const actualRepo='k4mik4zz3-droid/zeroskilla-dev-studio';
 const tag='infernal-rift-unity-android-v2.32.4';
 const name='Infernal-Rift-Unity-v2.32.4.apk';
 const make=()=>release(tag,[name]);
 const row=make();
 const url=`https://github.com/${actualRepo}/releases/download/${tag}/${name}`;
 row.assets[0].browser_download_url=url;
 const catalog=buildCatalog([row],{},actualRepo);
 const file=catalog.releases['infernal-rift'].versions[0].files[0];
 assert.equal(file.url,url+'?download=1');
 assert.equal(file.sha256,digest.slice(7));
 assert.equal(file.sizeBytes,100);
 const otherRepo=buildCatalog([make()],{},repo);
 assert.equal(otherRepo.releases['infernal-rift'].versions[0].files[0].url,make().assets[0].browser_download_url);
 row.assets[0].browser_download_url=url+'?untrusted=1';
 assert.deepEqual(buildCatalog([row],{},actualRepo).releases['infernal-rift'].versions,[]);
});
test('Highest semantic version independently for engine and platform',()=>{
 const r=buildCatalog([
  release('infernal-rift-unity-v2.9.0',['Infernal-Rift-Unity-v2.9.0.apk','Infernal-Rift-Unity-v2.9.0-Windows-PC.zip']),
  release('infernal-rift-unity-android-v2.15.2',['Infernal-Rift-Unity-v2.15.2.apk']),
  release('infernal-rift-unity-windows-v2.14.1',['Infernal-Rift-Unity-v2.14.1-Windows-PC.zip']),
  release('infernal-rift-native-v0.346.0',['Infernal-Rift-v0.346.0.apk'])
 ],{planned:[{tag:'infernal-rift-unity-v99.0.0'}]},repo).releases['infernal-rift'].versions;
 assert.equal(r.length,3);
 assert.deepEqual(Object.fromEntries(r.map(v=>[v.channel,v.version])),{'unity-android':'v2.15.2','unity-windows':'v2.14.1','native-android':'v0.346.0'});
});
test('Reject drafts, previews, source ZIPs, debug, Forge, missing hashes and foreign URLs',()=>{
 const bad=release('padbridge-windows-v9.0.0',['PadBridge-v9.0.0-Windows-x64.zip']);bad.assets[0].digest=null;
 const foreign=release('padbridge-windows-v8.0.0',['PadBridge-v8.0.0-Windows-x64.zip']);foreign.assets[0].browser_download_url='https://example.com/file.zip';
 const r=buildCatalog([
  release('infernal-forge-windows-v99.0.0',['Infernal-Forge.zip']),
  release('photomind-android-v99.0.0',['PhotoMind-v99.0.0.apk']),
  release('padbridge-windows-v6.0.0',['PadBridge-v6.0.0-Windows-x64.zip'],{draft:true}),
  release('padbridge-windows-v5.0.0',['PadBridge-v5.0.0-Windows-x64.zip'],{prerelease:true}),
  release('padbridge-windows-v4.0.0',['PadBridge-v4.0.0-zrodla.zip','PadBridge-v4.0.0-debug.zip']),bad,foreign,
  release('padbridge-windows-v0.1.12',['PadBridge-v0.1.12-Windows-x64.zip'])
 ],{},repo);
 assert.equal(Object.values(r.releases).flatMap(p=>p.versions).length,1);
 assert.equal(Object.hasOwn(r.releases,'photomind'),false);
 assert.equal(r.releases.padbridge.versions[0].version,'v0.1.12');
 assert.equal(r.releases.padbridge.versions[0].files[0].sha256,'a'.repeat(64));
});
test('Incomplete newer release does not hide latest available platform',()=>{
 const r=buildCatalog([release('moj-notatnik-android-v3.0.0',[]),release('moj-notatnik-android-v2.9.7',['Moj-Notatnik-v2.9.7.apk']),release('moj-notatnik-windows-v0.1.0',['Moj-Notatnik-v0.1.0-Windows-x64.zip'])],{},repo);
 assert.equal(r.releases['moj-notatnik'].versions.length,2);
 assert.equal(parseTag('infernal-rift-native-windows-v0.346.0'),null);
});

test('Read the explicit public change section without including packaging or validation',()=>{
 const body='Plik: app.apk\nSHA256: secret\n\n## Co nowego\n- **Lepszy odczyt kontrolera.**\n- Poprawiono zapis.\n\n## Weryfikacja\n- Wewnętrzny raport';
 assert.deepEqual(releaseNotes(body),{kind:'changes',items:['Lepszy odczyt kontrolera.','Poprawiono zapis.']});
 assert.equal(releaseNotes('Gotowa paczka.\nSHA256: abc'),null);
 assert.equal(releaseNotes('<!-- ## Co nowego\n- Ukryty tekst -->'),null);
 for(const bad of ['<img src=x onerror=alert(1)>','C:\\Users\\private\\notes.txt','token=private'])assert.throws(()=>releaseNotes('## Co nowego\n- Poprawna zmiana.\n- '+bad),/Nieprawidłowy/);
});

test('Latest release never inherits an older changelog or another platform change list',()=>{
 const rows=[release('moj-notatnik-android-v2.9.7',['Moj-Notatnik-v2.9.7.apk'],{body:'## Co nowego\n- Widget nagrywania.'}),release('moj-notatnik-android-v2.9.8',['Moj-Notatnik-v2.9.8.apk']),release('moj-notatnik-windows-v0.1.0',['Moj-Notatnik-v0.1.0-Windows-x64.zip'],{body:'## Informacje o wydaniu\n- Wersja Windows.'})];
 const versions=buildCatalog(rows,{},repo).releases['moj-notatnik'].versions;
 assert.equal(versions.find(v=>v.channel==='android').version,'v2.9.8');
 assert.equal(versions.find(v=>v.channel==='android').changelog,undefined);
 assert.equal(versions.find(v=>v.channel==='android').changelogStatus,'missing');
 assert.deepEqual(versions.find(v=>v.channel==='windows').changelog,{kind:'release',items:['Wersja Windows.']});
});

test('Preserve all long, wrapped and subdivided notes including those after item 20',()=>{
 const long='Pełny opis '+('dłuższej zmiany '.repeat(60)).trim();
 const expected=['Nowości: '+long,...Array.from({length:30},(_,i)=>'Nowości: Zmiana '+(i+1)+'.'),'Poprawki: Pełny opis z dalszą częścią punktu.'];
 const body='Wstęp.\n'.repeat(16000)+'\n## Co nowego\n### Nowości\n- '+long+'\n'+Array.from({length:30},(_,i)=>'- Zmiana '+(i+1)+'.').join('\n')+'\n### Poprawki\n- Pełny opis\n\n  z dalszą częścią punktu.\n\n```text\n- Prywatny przykład kodu.\n```\n## Instalacja\n- Nie należy do zmian.';
 assert.deepEqual(releaseNotes(body),{kind:'changes',items:expected});
});

test('Invalid current notes are diagnosed without silently keeping a partial list or selecting an old package',()=>{
 const versions=buildCatalog([
  release('moj-notatnik-android-v2.9.7',['Moj-Notatnik-v2.9.7.apk'],{body:'## Co nowego\n- Starsza zmiana.'}),
  release('moj-notatnik-android-v2.9.8',['Moj-Notatnik-v2.9.8.apk'],{body:'## Co nowego\n- Nowa zmiana.\n- token=private'})
 ],{},repo).releases['moj-notatnik'].versions;
 assert.equal(versions.length,1);
 assert.equal(versions[0].version,'v2.9.8');
 assert.equal(versions[0].changelogStatus,'invalid');
 assert.equal(versions[0].changelog,undefined);
});

test('Distribution notes stay distinct from application changes',()=>{
 assert.deepEqual(releaseNotes('## Zmiany w dystrybucji\n- Podpis produkcyjny.\n\n## Suma pliku\n- abc'),{kind:'distribution',items:['Podpis produkcyjny.']});
});

test('The actual project page renders every note, including long entries after item 20',async()=>{
 const actualRepo='k4mik4zz3-droid/zeroskilla-dev-studio';
 const items=Array.from({length:31},(_,i)=>'Zmiana '+i+'. '+(i===30?'Dalszy pełny opis '.repeat(55):''));
 const row=release('moj-notatnik-android-v2.9.8',['Moj-Notatnik-v2.9.8.apk'],{body:'## Co nowego\n'+items.map(item=>'- '+item).join('\n')});
 row.assets[0].browser_download_url=row.assets[0].browser_download_url.replace(repo,actualRepo);
 row.html_url=`https://github.com/${actualRepo}/releases/tag/${row.tag_name}`;
 const catalog=buildCatalog([row],{},actualRepo);
 const elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{textContent:'',innerHTML:'',dataset:{},addEventListener(){}});return elements.get(id);};
 const source=await readFile(new URL('../dist/project-page.js',import.meta.url),'utf8');
 runInNewContext(source,{URL,Intl,document:{body:{dataset:{project:'moj-notatnik'}},getElementById:get,querySelectorAll:()=>[]},fetch:async()=>({ok:true,json:async()=>catalog})});
 await new Promise(setImmediate);
 const html=get('download-list').innerHTML;
 assert.equal((html.match(/<li>/g)||[]).length,31);
 assert.ok(html.includes(items[30].trim()));
 assert.ok(html.includes('<h4>Co nowego</h4>'));
 assert.equal(get('availability').textContent,'Dostępne do pobrania');
 assert.equal(get('history-controls').hidden,true);
 assert.equal(get('history-engine-label').hidden,true);
 assert.equal(get('history-platform-label').hidden,true);
 assert.equal((get('history-list').innerHTML.match(/<li>/g)||[]).length,31);
});

test('History contains older verified versions while downloads keep only the latest channel',()=>{
 const rows=[
  release('infernal-rift-unity-android-v2.15.4',['Infernal-Rift-Unity-v2.15.4.apk'],{published_at:'2026-10-22T12:00:00Z',body:'## Co nowego\n- Nowa zmiana.'}),
  release('infernal-rift-unity-android-v2.15.3',['Infernal-Rift-Unity-v2.15.3.apk'],{published_at:'2026-10-24T12:00:00Z',body:'## Co nowego\n- Starsza zmiana.'}),
  release('infernal-rift-native-v0.346.0',['Infernal-Rift-v0.346.0.apk'])
 ];
 const entry=buildCatalog(rows,{},repo).releases['infernal-rift'];
 assert.equal(entry.versions.length,2);
 assert.equal(entry.versions.find(v=>v.channel==='unity-android').version,'v2.15.4');
 assert.deepEqual(entry.history.map(v=>v.version),['v2.15.3','v0.346.0','v2.15.4']);
 assert.ok(entry.history.every(v=>!Object.hasOwn(v,'files')));
 assert.equal(entry.history.find(v=>v.version==='v2.15.3').changelog.items[0],'Starsza zmiana.');
});

test('Canonical platform tags deduplicate a legacy history channel without losing the other platform',()=>{
 const entry=buildCatalog([
  release('infernal-rift-unity-v2.14.1',['Infernal-Rift-Unity-v2.14.1.apk','Infernal-Rift-Unity-v2.14.1-Windows-PC.zip']),
  release('infernal-rift-unity-android-v2.14.1',['Infernal-Rift-Unity-v2.14.1.apk']),
  release('infernal-rift-unity-android-v2.14.2',['Infernal-Rift-Unity-v2.14.2.apk'],{draft:true})
 ],{},repo).releases['infernal-rift'];
 assert.equal(entry.history.length,2);
 assert.equal(entry.history.find(v=>v.platform==='Android').tag,'infernal-rift-unity-android-v2.14.1');
 assert.equal(entry.history.find(v=>v.platform==='Windows').tag,'infernal-rift-unity-v2.14.1');
 assert.equal(entry.versions.length,2);
});

test('A shared legacy release keeps Android-only and Windows-only changes in the correct history',()=>{
 const body='## Co nowego\n### Wspólne\n- Wspólna poprawka.\n### Android\n- Obrót telefonu.\n### PC\n- Kursor myszy.\n## Instalacja\n- To nie jest zmiana.';
 const entry=buildCatalog([release('infernal-rift-unity-v2.14.1',['Infernal-Rift-Unity-v2.14.1.apk','Infernal-Rift-Unity-v2.14.1-Windows-PC.zip'],{body})],{},repo).releases['infernal-rift'];
 assert.deepEqual(entry.history.find(v=>v.platform==='Android').changelog.items,['Wspólne: Wspólna poprawka.','Android: Obrót telefonu.']);
 assert.deepEqual(entry.history.find(v=>v.platform==='Windows').changelog.items,['Wspólne: Wspólna poprawka.','PC: Kursor myszy.']);
 assert.equal(releaseNotes(body).items.length,3);
});

test('Actual history controls filter platform and engine, and never render archived package downloads',async()=>{
 const actualRepo='k4mik4zz3-droid/zeroskilla-dev-studio';
 const rows=[release('infernal-rift-unity-android-v2.15.8',['Infernal-Rift-Unity-v2.15.8.apk']),release('infernal-rift-unity-android-v2.15.7',['Infernal-Rift-Unity-v2.15.7.apk']),release('infernal-rift-unity-windows-v2.15.9',['Infernal-Rift-Unity-v2.15.9-Windows-PC.zip']),release('infernal-rift-native-v0.346.0',['Infernal-Rift-v0.346.0.apk'])];
 for(const r of rows){r.body='## Co nowego\n- Zmiana '+r.tag_name+'.';r.html_url=`https://github.com/${actualRepo}/releases/tag/${r.tag_name}`;for(const f of r.assets)f.browser_download_url=f.browser_download_url.replace(repo,actualRepo);}
 const catalog=buildCatalog(rows,{},actualRepo),elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{textContent:'',innerHTML:'',dataset:{},events:{},addEventListener(name,action){this.events[name]=action;}});return elements.get(id);};
 const source=await readFile(new URL('../dist/project-page.js',import.meta.url),'utf8');
 runInNewContext(source,{URL,Intl,document:{body:{dataset:{project:'infernal-rift'}},getElementById:get,querySelectorAll:()=>[]},fetch:async()=>({ok:true,json:async()=>catalog})});
 await new Promise(setImmediate);
 const count=()=>((get('history-list').innerHTML.match(/<details class="history-item"/g))||[]).length;
 assert.equal(count(),4);
 assert.equal(get('history-controls').hidden,false);
 assert.ok(!get('history-list').innerHTML.includes('/releases/download/'));
 assert.ok(!get('download-list').innerHTML.includes('v2.15.7.apk'));
 get('history-platform').value='Android';get('history-platform').onchange();
 assert.equal(count(),3);
 get('history-engine').value='Unity';get('history-engine').onchange();
 assert.equal(count(),2);
 get('history-engine').value='Własny silnik';get('history-engine').onchange();
 assert.equal(count(),1);
 get('history-platform').value='Windows';get('history-platform').onchange();
 assert.equal(count(),0);
 assert.ok(get('history-list').innerHTML.includes('Brak aktualizacji dla wybranych filtrów.'));
});

test('Open pages receive new release data every minute and upon returning to the tab',async()=>{
 const source=await readFile(new URL('../dist/release-feed.js',import.meta.url),'utf8');
 const events={},calls=[],delivered=[];let tick,revision=1;
 const document={hidden:false,addEventListener(name,fn){events[name]=fn;}};
 const context={document,AbortSignal,Date,URL,setTimeout,clearTimeout,setInterval(fn,ms){assert.equal(ms,60000);tick=fn;return 1;},clearInterval(){},fetch:async(url)=>{calls.push(url);return {ok:true,json:async()=>({schemaVersion:2,lastChecked:'2026-10-25T08:00:00Z',releases:{padbridge:{versions:[{version:'v0.1.'+revision}]}}})}}};
 runInNewContext(source,context);
 const stop=context.ZeroSkillaReleases.watch(data=>delivered.push(data));
 await context.ZeroSkillaReleases.refresh();
 assert.equal(delivered.length,1);
 assert.ok(calls[0].startsWith('https://k4mik4zz3-droid.github.io/zeroskilla-dev-studio/releases.json?v='));
 tick();await context.ZeroSkillaReleases.refresh();
 assert.equal(delivered.length,1,'Unchanged data must not collapse open history or rerender controls');
 revision=2;tick();await context.ZeroSkillaReleases.refresh();
 assert.equal(delivered.length,2);assert.equal(delivered[1].releases.padbridge.versions[0].version,'v0.1.2');
 document.hidden=true;const count=calls.length;tick();assert.equal(calls.length,count);
 revision=3;document.hidden=false;events.visibilitychange();await context.ZeroSkillaReleases.refresh();
 assert.equal(delivered[2].releases.padbridge.versions[0].version,'v0.1.3');stop();
});

test('A temporary source outage keeps newer data instead of reverting to an older hosted catalog',async()=>{
 const source=await readFile(new URL('../dist/release-feed.js',import.meta.url),'utf8');
 let offline=false,failAll=false;const delivered=[],errors=[];
 const context={AbortSignal,Date,setTimeout,clearTimeout,document:{addEventListener(){}},setInterval(){return 1},clearInterval(){},fetch:async(url)=>{
  if(failAll||(offline&&url.startsWith('https:')))throw Error('Temporary outage');
  return {ok:true,json:async()=>({schemaVersion:2,lastChecked:url.startsWith('https:')?'2026-10-25T08:01:00Z':'2026-10-25T08:00:00Z',releases:{padbridge:{versions:[{version:url.startsWith('https:')?'v0.1.13':'v0.1.12'}]}}})};
 }};
 runInNewContext(source,context);context.ZeroSkillaReleases.watch(data=>delivered.push(data),error=>errors.push(error));
 await context.ZeroSkillaReleases.refresh();offline=true;await context.ZeroSkillaReleases.refresh();
 failAll=true;await context.ZeroSkillaReleases.refresh();
 assert.equal(delivered.length,1);assert.equal(delivered[0].releases.padbridge.versions[0].version,'v0.1.13');assert.equal(errors.length,0);
});

test('Local release data remains available when the primary source cannot be read',async()=>{
 const source=await readFile(new URL('../dist/release-feed.js',import.meta.url),'utf8');const delivered=[];
 const context={AbortSignal,Date,setTimeout,clearTimeout,document:{addEventListener(){}},setInterval(){return 1},clearInterval(){},fetch:async(url)=>{
  if(url.startsWith('https:'))return {ok:true,json:async()=>({schemaVersion:1})};
  return {ok:true,json:async()=>({schemaVersion:2,lastChecked:'2026-10-25T08:00:00Z',releases:{padbridge:{versions:[]}}})};
 }};
 runInNewContext(source,context);context.ZeroSkillaReleases.watch(data=>delivered.push(data));await context.ZeroSkillaReleases.refresh();
 assert.equal(delivered.length,1);
});

test('Mobile browsers without AbortSignal.timeout or AbortController still load public releases',async()=>{
 const source=await readFile(new URL('../dist/release-feed.js',import.meta.url),'utf8');
 for(const controls of [{AbortSignal:{},AbortController},{}]){
  const delivered=[],errors=[],options=[];
  const context={...controls,setTimeout,clearTimeout,Date,document:{addEventListener(){}},setInterval(){return 1},clearInterval(){},fetch:async(url,request)=>{
   options.push(request);return {ok:true,json:async()=>({schemaVersion:2,lastChecked:'2026-10-25T08:00:00Z',releases:{padbridge:{versions:[]}}})};
  }};
  runInNewContext(source,context);context.ZeroSkillaReleases.watch(data=>delivered.push(data),error=>errors.push(error));
  await context.ZeroSkillaReleases.refresh();
  assert.equal(delivered.length,1);assert.equal(errors.length,0);assert.equal(options.length,2);
  assert.equal(Object.hasOwn(options[0],'signal'),Boolean(controls.AbortController));
 }
});

test('A stalled cross-site request cannot delay rendering the same-site mobile catalog',async()=>{
 const source=await readFile(new URL('../dist/release-feed.js',import.meta.url),'utf8');
 const delivered=[],timeouts=new Map();let nextId=0;
 const context={Date,document:{addEventListener(){}},setInterval(){return 1},clearInterval(){},
  setTimeout(fn){timeouts.set(++nextId,fn);return nextId},clearTimeout(id){timeouts.delete(id)},fetch:async(url)=>{
   if(url.startsWith('https:'))return new Promise(()=>{});
   return {ok:true,json:async()=>({schemaVersion:2,lastChecked:'2026-10-25T08:00:00Z',releases:{padbridge:{versions:[{version:'v0.1.12'}]}}})};
  }};
 runInNewContext(source,context);context.ZeroSkillaReleases.watch(data=>delivered.push(data));
 await new Promise(setImmediate);
 assert.equal(delivered.length,1,'Local catalog should render before the remote request times out');
 assert.equal(delivered[0].releases.padbridge.versions[0].version,'v0.1.12');
 assert.equal(timeouts.size,1);
 for(const expire of timeouts.values())expire();
 await context.ZeroSkillaReleases.refresh();
 assert.equal(timeouts.size,0);
});


test('Top downloads select one latest file per system and link to that exact changelog after live updates',async()=>{
 const actualRepo='k4mik4zz3-droid/zeroskilla-dev-studio';
 function catalog(windows){
  const rows=[release('infernal-rift-native-v0.346.0',['Infernal-Rift-v0.346.0.apk']),release('infernal-rift-unity-android-v2.9.0',['Infernal-Rift-Unity-v2.9.0.apk']),release('infernal-rift-unity-android-v2.10.0',['Infernal-Rift-Unity-v2.10.0.apk']),release('infernal-rift-unity-windows-v'+windows,['Infernal-Rift-Unity-v'+windows+'-Windows-PC.zip'])];
  for(const r of rows){r.body='## Co nowego\n- Zmiana '+r.tag_name+'.';r.html_url=`https://github.com/${actualRepo}/releases/tag/${r.tag_name}`;for(const f of r.assets)f.browser_download_url=f.browser_download_url.replace(repo,actualRepo);}
  const data=buildCatalog(rows,{},actualRepo);
  data.releases['infernal-rift'].versions.reverse();
  return data;
 }
 const elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{textContent:'',innerHTML:'',dataset:{},addEventListener(){}});return elements.get(id);};
 let update;
 const source=await readFile(new URL('../dist/project-page.js',import.meta.url),'utf8');
 runInNewContext(source,{URL,Intl,document:{body:{dataset:{project:'infernal-rift'}},getElementById:get,querySelectorAll:()=>[]},ZeroSkillaReleases:{watch(fn){update=fn;}}});
 function check(windows){
  const html=get('latest-downloads').innerHTML,downloads=get('download-list').innerHTML;
  assert.equal(get('latest-downloads').dataset.count,'2');
  assert.equal((html.match(/class="latest-download"/g)||[]).length,2);
  assert.ok(html.includes('Infernal-Rift-Unity-v2.10.0.apk'));
  assert.ok(html.includes('Infernal-Rift-Unity-v'+windows+'-Windows-PC.zip'));
  assert.ok(!html.includes('v2.9.0.apk')&&!html.includes('v0.346.0.apk'));
  const targets=[...html.matchAll(/href="#([^"]+)"/g)].map(m=>decodeURIComponent(m[1]));
  assert.deepEqual(targets,['zmiany-unity-android-v2.10.0','zmiany-unity-windows-v'+windows]);
  for(const id of targets){
   assert.equal(downloads.split('id="'+id+'"').length-1,1);
   assert.ok(!get('history-list').innerHTML.includes('id="'+id+'"'));
   const body=downloads.slice(downloads.indexOf('id="'+id+'"')).split('</section>')[0];
   assert.ok(body.includes('Zmiana infernal-rift-'+id.replace('zmiany-','')+'.'));
  }
 }
 update(catalog('2.8.0'));check('2.8.0');
 update(catalog('2.11.0'));check('2.11.0');
 assert.ok(!get('latest-downloads').innerHTML.includes('zmiany-unity-windows-v2.8.0'));
 assert.ok(!get('download-list').innerHTML.includes('id="zmiany-unity-windows-v2.8.0"'));
});

test('Top downloads show only a real available system and clear links for missing or invalid files and load errors',async()=>{
 const actualRepo='k4mik4zz3-droid/zeroskilla-dev-studio';
 const row=release('volvio-scanner-android-v3.17.0',['VolVio-Scanner-v3.17.0.apk'],{body:'## Co nowego\n- Zmiana Androida.'});
 row.assets[0].browser_download_url=row.assets[0].browser_download_url.replace(repo,actualRepo);
 row.html_url=`https://github.com/${actualRepo}/releases/tag/${row.tag_name}`;
 const data=buildCatalog([row],{},actualRepo),elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,{textContent:'',innerHTML:'',dataset:{},addEventListener(){}});return elements.get(id);};
 let update,fail;
 const source=await readFile(new URL('../dist/project-page.js',import.meta.url),'utf8');
 runInNewContext(source,{URL,Intl,document:{body:{dataset:{project:'volvio-scanner'}},getElementById:get,querySelectorAll:()=>[]},ZeroSkillaReleases:{watch(fn,error){update=fn;fail=error;}}});
 update(data);
 assert.equal(get('latest-downloads').dataset.count,'1');
 assert.equal((get('latest-downloads').innerHTML.match(/>Opis zmian</g)||[]).length,1);
 assert.ok(!get('latest-downloads').innerHTML.includes('Windows'));
 assert.ok(get('latest-downloads').innerHTML.includes('#zmiany-android-v3.17.0'));
 const bad=JSON.parse(JSON.stringify(data));bad.releases['volvio-scanner'].versions[0].files[0].sha256='bad';
 update(bad);
 assert.equal(get('latest-downloads').dataset.count,'0');
 assert.ok(!get('latest-downloads').innerHTML.includes('/releases/download/'));
 update({schemaVersion:2,releases:{}});
 assert.equal(get('latest-downloads').dataset.count,'0');
 update(data);fail();
 assert.ok(!get('latest-downloads').innerHTML.includes('/releases/download/'));
 assert.ok(!get('latest-downloads').innerHTML.includes('href="#zmiany-'));
});

test('Galeria każdego projektu zawiera obrazy, miniatury i opisy dla jego systemów',async()=>{
 const load=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8');
 const catalog=JSON.parse((await load('index.html')).match(/const catalog = (\[[\s\S]*?\]);/)[1]);
 const window={};
 runInNewContext(await load('gallery-data.js'),{window});
 const files=new Set();
 for(const project of catalog){
   const page=await load(project.id+'.html');
   assert.match(page,/id="galeria"/);
   assert.match(page,/src="\.\/gallery\.js/);
   const views=window.studioShots[project.id];
   assert.ok(views?.length,project.id);
   for(const system of project.platforms||[project.platform])
     assert.ok(views.some(s=>s.system===system),project.id+' / '+system);
   for(const {file,version,title,w,h,points} of views){
     assert.match(file,/^[a-z0-9-]+\.webp$/);
     assert.match(version,/^\d+\.\d+(\.\d+)?$/);
     assert.ok(title&&w>0&&h>0&&points.length>=2,file);
     for(const [x,y,text] of points)assert.ok(x>0&&x<100&&y>0&&y<100&&text.trim(),file);
     assert.ok(!files.has(file),file);
     files.add(file);
     for(const prefix of ['','sm-']){
       const image=await readFile(new URL('../dist/shots/'+prefix+file,import.meta.url));
       assert.equal(image.toString('ascii',8,12),'WEBP',file);
     }
   }
 }
});
