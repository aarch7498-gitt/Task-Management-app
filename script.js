(function(){
  var $=function(s){return document.querySelector(s)};
  var mem={};
  function get(k,d){try{var v=localStorage.getItem(k);return v===null?(k in mem?mem[k]:d):JSON.parse(v);}catch(e){return k in mem?mem[k]:d;}}
  function put(k,v){mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
  function sha(s){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0')}).join('');});}

  var root=document.documentElement;
  try{var th=localStorage.getItem('tf_theme');if(th)root.setAttribute('data-theme',th);}catch(e){}
  $('#themeBtn').onclick=function(){
    var dark=root.getAttribute('data-theme')==='dark'||(!root.getAttribute('data-theme')&&matchMedia('(prefers-color-scheme: dark)').matches);
    var n=dark?'light':'dark';root.setAttribute('data-theme',n);try{localStorage.setItem('tf_theme',n);}catch(e){}
  };

  /* ---------- auth ---------- */
  var mode='login',me=null,tasks=[];
  function setMode(m){
    mode=m;var reg=m==='register';
    $('#tabLogin').setAttribute('aria-selected',!reg);$('#tabReg').setAttribute('aria-selected',reg);
    $('#nameWrap').hidden=!reg;$('#authBtn').textContent=reg?'Create account':'Log in';
    $('#aPass').autocomplete=reg?'new-password':'current-password';$('#authErr').textContent='';
  }
  $('#tabLogin').onclick=function(){setMode('login')};
  $('#tabReg').onclick=function(){setMode('register')};

  $('#authForm').onsubmit=function(e){
    e.preventDefault();
    var email=$('#aEmail').value.trim().toLowerCase(),pass=$('#aPass').value,users=get('tf_users',{}),err=$('#authErr');
    err.textContent='';
    if(mode==='register'){
      var name=$('#aName').value.trim()||email.split('@')[0];
      if(users[email]){err.textContent='This email is already registered. Please log in.';return;}
      var salt=uid()+uid();
      sha(salt+pass).then(function(h){users[email]={name:name,salt:salt,hash:h};put('tf_users',users);start(email);});
    }else{
      var u=users[email];
      if(!u){err.textContent='No account found for this email.';return;}
      sha(u.salt+pass).then(function(h){if(h!==u.hash){err.textContent='Wrong password. Please try again.';return;}start(email);});
    }
  };
  function start(email){put('tf_session',email);$('#authForm').reset();load();}
  $('#logout').onclick=function(){put('tf_session',null);load();};

  /* ---------- data ---------- */
  function tkey(){return 'tf_tasks_'+me;}
  function save(){put(tkey(),tasks);render();}
  function load(){
    me=get('tf_session',null);var users=get('tf_users',{});
    if(me&&users[me]){
      $('#auth').hidden=true;$('#app').hidden=false;$('#uName').textContent=users[me].name;
      tasks=get(tkey(),null);
      if(!tasks){tasks=[
        {id:uid(),title:'Welcome to TaskFlow',desc:'Use the arrow buttons to move a task between columns.',priority:'medium',due:'',status:'todo'},
        {id:uid(),title:'Add your first real task',desc:'Click New task at the top.',priority:'high',due:'',status:'doing'}];put(tkey(),tasks);}
      render();
    }else{me=null;tasks=[];$('#app').hidden=true;$('#auth').hidden=false;}
  }

  /* ---------- render ---------- */
  var COLS=[['todo','To do'],['doing','In progress'],['done','Done']];
  function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function fmt(d){var p=d.split('-');return new Date(p[0],p[1]-1,p[2]).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});}
  function render(){
    var q=$('#q').value.trim().toLowerCase(),fp=$('#fp').value,t0=today();
    var shown=tasks.filter(function(t){return(!fp||t.priority===fp)&&(!q||(t.title+' '+t.desc).toLowerCase().indexOf(q)>-1);});
    var late=tasks.filter(function(t){return t.due&&t.due<t0&&t.status!=='done';}).length;
    var done=tasks.filter(function(t){return t.status==='done';}).length,pct=tasks.length?Math.round(done/tasks.length*100):0;
    $('#sTotal').textContent=tasks.length;$('#sDoing').textContent=tasks.filter(function(t){return t.status==='doing';}).length;
    $('#sLate').textContent=late;$('#sPct').textContent=pct+'%';$('#sBar').style.width=pct+'%';
    $('#board').innerHTML=COLS.map(function(c,i){
      var list=shown.filter(function(t){return t.status===c[0];});
      return '<section class="col" aria-label="'+c[1]+'"><h2>'+c[1]+' <em>'+list.length+'</em></h2>'+
        (list.length?list.map(function(t){
          var isLate=t.due&&t.due<t0&&t.status!=='done';
          return '<article class="card '+esc(t.priority)+(t.status==='done'?' done':'')+'" data-id="'+t.id+'"><h3>'+esc(t.title)+'</h3>'+
            (t.desc?'<p>'+esc(t.desc)+'</p>':'')+
            '<div class="meta"><span class="pill">'+esc(t.priority)+'</span>'+(t.due?'<span class="pill'+(isLate?' late':'')+'">'+(isLate?'Overdue · ':'Due ')+fmt(t.due)+'</span>':'')+'</div>'+
            '<div class="acts">'+(i>0?'<button class="btn small" data-act="prev" aria-label="Move back">←</button>':'')+(i<2?'<button class="btn small" data-act="next" aria-label="Move forward">→</button>':'')+
            '<button class="btn small" data-act="edit">Edit</button><button class="btn small danger" data-act="del">Delete</button></div></article>';
        }).join(''):'<div class="empty">Nothing here yet</div>')+'</section>';
    }).join('');
  }
  $('#q').oninput=render;$('#fp').onchange=render;

  $('#board').onclick=function(e){
    var b=e.target.closest('button[data-act]');if(!b)return;
    var id=b.closest('.card').dataset.id,t=tasks.filter(function(x){return x.id===id;})[0],act=b.dataset.act;
    var order=['todo','doing','done'],i=order.indexOf(t.status);
    if(act==='next'){t.status=order[i+1];save();}
    else if(act==='prev'){t.status=order[i-1];save();}
    else if(act==='edit'){openDlg(t);}
    else if(act==='del'){
      if(b.classList.contains('armed')){tasks=tasks.filter(function(x){return x.id!==id;});save();}
      else{b.classList.add('armed');b.textContent='Sure?';setTimeout(function(){if(b.isConnected){b.classList.remove('armed');b.textContent='Delete';}},3000);}
    }
  };

  /* ---------- dialog (create / update) ---------- */
  var editing=null,dlg=$('#dlg');
  function openDlg(t){
    editing=t||null;$('#dTitle').textContent=t?'Edit task':'New task';
    $('#tTitle').value=t?t.title:'';$('#tDesc').value=t?t.desc:'';$('#tPri').value=t?t.priority:'medium';
    $('#tDue').value=t?t.due:'';$('#tStat').value=t?t.status:'todo';
    if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
    $('#tTitle').focus();
  }
  function closeDlg(){if(dlg.close)dlg.close();else dlg.removeAttribute('open');}
  $('#newBtn').onclick=function(){openDlg(null)};
  $('#cancel').onclick=closeDlg;
  $('#tForm').onsubmit=function(e){
    e.preventDefault();
    var d={title:$('#tTitle').value.trim(),desc:$('#tDesc').value.trim(),priority:$('#tPri').value,due:$('#tDue').value,status:$('#tStat').value};
    if(!d.title)return;
    if(editing){Object.assign(editing,d);}else{d.id=uid();tasks.unshift(d);}
    closeDlg();save();
  };

  /* ---------- real-time sync across tabs ---------- */
  window.addEventListener('storage',function(e){
    if(e.key==='tf_session'){load();}
    else if(me&&e.key===tkey()){tasks=get(tkey(),[]);render();}
  });

  load();
})();
