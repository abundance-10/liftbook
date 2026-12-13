/* Female Beginner v8: revised exercise selection, sequence and progression. */
(function () {
  'use strict';
  const VERSION='female-v8';
  const PROFILE=[
    ['Profile','30yo Female'],
    ['Height & Weight','151 cm / 42.7 kg'],
    ['Current Body Fat','23.2% / Maintain']
  ];
  const RULES=[
    ['Progressive Overload',['Increase weight after both sets reach 8 reps at 3 RIR.','Keep technique controlled. Use the smallest weight increase.','Use back support for shoulder presses. Keep hinges light.']],
    ['Nutritional Support',['75-90 g protein daily.','Start near maintenance calories.','Review progress every 2-3 weeks.']]
  ];
  const PRIMARY=[
    ['Front delts','2 + shared','2 dumbbell shoulder press sets; chest pressing assists'],
    ['Side delts','2 focused','2 dumbbell lateral raise sets; shoulder press assists'],
    ['Rear delts','2 + rows','2 reverse pec deck sets; rows assist'],
    ['TOTAL CHEST','4 total','2 machine presses + 2 dumbbell incline presses'],
    ['Upper chest','2 focus','2 dumbbell incline presses; included in total chest'],
    ['Middle / lower chest','2 variable','2 machine presses; setup affects emphasis'],
    ['Lats / outer back','2 + 4 shared','2 pulldowns + 4 rows; assisted pull-up optional'],
    ['Mid-back / rhomboids','4 rows','2 wide-grip cable rows + 2 cable rows to abs'],
    ['LOWER BACK / spinal erectors','2 hinge + brace','2 Romanian deadlift sets; other lifts require bracing'],
    ['Triceps','4 + presses','2 overhead extensions + 2 rope pushdowns; presses assist'],
    ['Biceps','4 + pulls','2 dumbbell curls + 2 hammer curls; pulls assist'],
    ['Abs / trunk stability','2 per side','Pallof press trains abdominal bracing and anti-rotation'],
    ['Glutes / hip extensors','2 focus + 4 compound + 2 variable','2 thrusts/bridges, 2 squats, 2 RDLs, 2 leg presses'],
    ['QUADS','6 targeted','2 goblet squats + 2 leg press + 2 leg extension'],
    ['HAMSTRINGS','4 targeted','2 leg curls + 2 Romanian deadlifts'],
    ['CALVES','2 total','2 calf raise sets on Day 2']
  ];
  const ADDITIONAL=[
    ['Neck','0 direct','No dedicated neck exercise'],
    ['Upper traps','0 isolated','Shoulder press and rows contribute; no shrug work'],
    ['Middle traps','4 shared','Rowing recruits scapular retractors'],
    ['Lower traps','0 isolated','Rows, pulldowns and shoulder press recruit variably'],
    ['Rotator cuff','0 isolated','Presses and rowing require stabilization'],
    ['Serratus anterior','0 isolated','Chest and shoulder presses contribute indirectly'],
    ['Triceps long head','2 direct + shared','2 overhead extension sets; pushdowns assist'],
    ['Brachialis','2 emphasis + shared','2 hammer curl sets; dumbbell curls and pulls assist'],
    ['Brachioradialis','2 + pulls','Hammer curls, rows and pulldowns assist'],
    ['Forearms / grip','0 isolated','Rows, curls, and RDLs challenge grip'],
    ['Obliques','2 per side','Pallof press resists unwanted trunk rotation'],
    ['Deep core / stabilizers','2 per side','Pallof press plus bracing during compound lifts'],
    ['Hip flexors','0 direct','No dedicated hip-flexor exercise'],
    ['Hip abductors: glute med/min','0 isolated','Stabilize squats'],
    ['Hip adductors','0 isolated','Squats and leg press load adductor magnus'],
    ['Hip external rotators','0 isolated','Stabilize hips during squats and hinges'],
    ['Gastrocnemius','2 focused','2 straight-knee calf raises'],
    ['Soleus','2 involved','Calf raise also trains soleus'],
    ['Tibialis anterior','0 direct','No dorsiflexion sets']
  ];
  const GUIDE=[
    'Focused sets prioritize a muscle; shared sets also recruit it.',
    'Exposure categories overlap; do not add them as equal hard sets.',
    'Optional assisted pull-up is excluded from 40 working sets.',
    'Glute bridges and hip thrust machines are alternatives, not extra sets.',
    'Pallof press: both sides per set; 6-8 reps each side. Rest after both sides.'
  ];
  const DOC_HEADER='LIFTBOOK | TRAINING PROGRAM | VERSION '+VERSION;
  const PAGE_ONE_TITLE='Female Beginner Workout Plan';
  const PAGE_TWO_TITLE='Weekly Muscle Coverage';
  const MUSCLE_INTRO='Direct working sets, shared stimulus and accessory muscle coverage.';
  const VOLUME_NOTE='40 working sets | +1 optional assisted pull-up set';
  const COVERAGE_NOTE='40 weekly working sets. Monitor recovery and progress.';
  const COLORS={
    bg:'#0b1423',navy:'#111e30',panel:'#16263d',panel2:'#203b5b',
    accent:'#65b9fb',soft:'#a8caec',text:'#eff6ff',muted:'#b1c4da',line:'#34506c'
  };
  function days() {
    return DAYS.map(function(day) {return {
      day:day,
      exercises:FEMALE_EXERCISES.filter(function(ex){return ex.day===day;}),
      sets:FEMALE_EXERCISES.filter(function(ex){return ex.day===day&&!ex.optional;}).reduce(function(n,ex){return n+ex.sets;},0)
    };});
  }
  function exerciseName(ex){
    return ex.name;
  }
  function formatRest(sec) {
    if(!sec)return '';
    return sec%60===0 ? sec/60+' min':sec+' sec';
  }
  function dose(ex) {
    return (ex.optional?'1 optional set':ex.sets+' sets')+' x '+ex.min+'-'+ex.max+' reps'+(ex.perSide?' per side':'');
  }
  function attr(s) {
    return esc(s);
  }
  function rirLabel(ex){return String(ex.rir).replace(/[–—‐−]/g,'-');}
  function cardRows(items){
    return items.map(function(row) {
      return '<article class="lp-muscle-row"><div class="lp-muscle-head"><strong>'+attr(row[0])+'</strong><span>'+attr(row[1])+'</span></div><p>'+attr(row[2])+'</p></article>';
    }).join('');
  }
  function pageHeader(title,intro) {
    return '<header class="lp-doc-header"><div class="lp-doc-kicker">'+attr(DOC_HEADER)+'</div>'
      +'<h1>'+attr(title)+'</h1>'
      +(intro?'<p>'+attr(intro)+'</p>':'')
      +'</header>';
  }
  function pageFooter(number) {
    return '<footer class="lp-doc-footer"><span>'+attr(DOC_HEADER)+'</span>'
      +'<span>Page '+number+' of 2</span></footer>';
  }
  function sessionSummary(d,total) {
    return '<div class="lp-volume-grid">'+d.map(function(group){
      return '<div><span>Day '+group.day+'</span><strong>'+group.sets+' sets</strong></div>';
    }).join('')+'<div><span>Weekly total</span><strong>'+total+' sets</strong></div></div>';
  }
  function render() {
    const d=days(),total=d.reduce(function(n,x){return n+x.sets;},0);
    return '<div class="lp-page">'
      +'<div class="lp-actions"><button type="button" class="btn primary lp-download" data-action="downloadPlanPdf">Download PDF</button></div>'
      +'<section class="lp-sheet lp-sheet-first" aria-label="Workout Plan, page 1 of 2">'
      +pageHeader(PAGE_ONE_TITLE,'')
      +'<div class="lp-sheet-content">'
      +'<div class="lp-profile">'+PROFILE.map(function(row){
        return '<div class="lp-profile-cell"><span>'+attr(row[0])+'</span><strong>'+attr(row[1])+'</strong></div>';
      }).join('')+'</div>'
      +'<div class="lp-days">'+d.map(function(group){
        return '<section class="lp-day"><header><strong>DAY '+group.day+'</strong><span>'+group.sets+' sets</span></header>'
          +group.exercises.map(function(ex){
            return '<div class="lp-ex"><strong class="lp-ex-name">'+attr(exerciseName(ex))+'</strong>'
              +'<strong class="lp-ex-dose">'+attr(dose(ex))+'</strong>'
              +'<div class="lp-ex-info"><span>'+attr(rirLabel(ex))+' RIR</span>'
              +'<span>'+attr(ex.rest?'Rest: '+formatRest(ex.rest):'Optional set')+'</span></div></div>';
          }).join('')+'</section>';
      }).join('')+'</div>'
      +'<section class="lp-rules"><h2>Key Execution & Progression Rules</h2><div class="lp-rule-grid">'+RULES.map(function(row){
        const lines=Array.isArray(row[1])?row[1]:[row[1]];
        return '<div><strong>'+attr(row[0])+'</strong><div class="lp-rule-lines">'+lines.map(function(line){
          return '<p>'+attr(line)+'</p>';
        }).join('')+'</div></div>';
      }).join('')+'</div></section>'
      +'<section class="lp-volume"><h2>Weekly Session Volume</h2>'+sessionSummary(d,total)
      +'<p>'+attr(VOLUME_NOTE)+'</p></section>'
      +'</div>'+pageFooter(1)+'</section>'
      +'<section class="lp-sheet lp-sheet-second" aria-label="Weekly Muscle Coverage, page 2 of 2">'
      +pageHeader(PAGE_TWO_TITLE,MUSCLE_INTRO)
      +'<div class="lp-sheet-content">'
      +sessionSummary(d,total)
      +'<div class="lp-muscle-cols"><section class="lp-muscle-col"><h3>Primary Muscle Areas</h3>'
      +'<div class="lp-muscle-columns"><span>Muscle Area</span><span>Weekly Exposure</span></div>'
      +cardRows(PRIMARY)+'</section>'
      +'<section class="lp-muscle-col"><h3>Additional Areas & Details</h3>'
      +'<div class="lp-muscle-columns"><span>Muscle Area</span><span>Weekly Exposure</span></div>'
      +cardRows(ADDITIONAL)+'</section></div>'
      +'<section class="lp-guide"><h2>How to Read the Muscle Doses</h2>'
      +GUIDE.map(function(item){return '<p>'+attr(item)+'</p>';}).join('')
      +'<strong>'+attr(COVERAGE_NOTE)+'</strong></section>'
      +'</div>'+pageFooter(2)+'</section>'
      +'</div>';
  }
  function createPdf() {
    const W=595.28,H=841.89, streams=[];
    const rgb=function(hex) {
      const v=hex.replace('#','');
      return [0,2,4].map(function(i){return (parseInt(v.slice(i,i+2),16)/255).toFixed(3);}).join(' ');
    };
    const fill=function(c){return rgb(c)+' rg';};
    const stroke=function(c){return rgb(c)+' RG';};
    const safe=function(x){
      return String(x).replace(/[–—‐−]/g,'-').replace(/×/g,'x').replace(/→/g,'->')
        .replace(/[\u2018\u2019]/g,"'").replace(/[\u00A0]/g,' ')
        .replace(/[^\x20-\x7e]/g,' ').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
    };
    const wrap=function(str,width,size,bold){
      const words=safe(str).replace(/\\([()])/g,'$1').split(/\s+/),lines=[];
      let row='';
      for(const word of words) {
        const trial=row?row+' '+word:word;
        if(row && trial.length*size*(bold?0.56:0.51)>width){lines.push(row);row=word;}
        else row=trial;
      }
      if(row)lines.push(row);
      return lines;
    };
    function page(){
      const commands=[];
      function rect(x,y,w,h,c) {commands.push(fill(c)+' '+x.toFixed(2)+' '+y.toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re f');}
      function line(x1,y1,x2,y2,c) {commands.push(stroke(c)+' 0.65 w '+x1+' '+y1+' m '+x2+' '+y2+' l S');}
      function text(x,y,value,size,bold,c){
        commands.push(fill(c)+' BT /'+(bold?'F2':'F1')+' '+size.toFixed(2)+' Tf 1 0 0 1 '+x.toFixed(2)+' '+y.toFixed(2)+' Tm ('+safe(value)+') Tj ET');
      }
      function multiline(x,y,value,size,color,maxWidth,maxLines,bold,leading){
        const lines=wrap(value,maxWidth,size,!!bold).slice(0,maxLines||3);
        for(let i=0;i<lines.length;i++)text(x,y-i*(leading||size+2),lines[i],size,!!bold,color);
      }
      function finish(){streams.push(commands.join('\n')+'\n');}
      return {rect,line,text,multiline,finish};
    }
    function heading(p,title,intro,pageNum){
      p.rect(0,0,W,H,COLORS.bg);
      p.rect(27,765,541,61,COLORS.navy);
      p.rect(27,765,4,61,COLORS.accent);
      p.text(40,804,DOC_HEADER,8.0,true,COLORS.soft);
      p.text(40,783,title,16,true,COLORS.text);
      if(intro)p.text(40,770,intro,7.4,false,COLORS.muted);
      p.line(28,39,567,39,COLORS.line);
      p.text(29,25,DOC_HEADER,7,false,COLORS.muted);
      p.text(509,25,'Page '+pageNum+' of 2',7,false,COLORS.muted);
    }
    {
      const p=page(), d=days(),colW=173;
      heading(p,PAGE_ONE_TITLE,'',1);
      PROFILE.forEach(function(row,i){
        const x=27+i*182;
        p.rect(x,706,colW,47,COLORS.panel);
        p.text(x+9,735,row[0],6.6,true,COLORS.soft);
        p.text(x+9,716,row[1],11,true,COLORS.text);
      });
      d.forEach(function(group,col){
        const x=27+col*182;
        p.rect(x,660,colW,34,COLORS.panel2);
        p.text(x+10,672,'DAY '+group.day,11.5,true,COLORS.text);
        p.text(x+119,672,group.sets+' sets',6.5,false,COLORS.soft);
        group.exercises.forEach(function(ex,i){
          const top=655-i*47;
          p.rect(x,top-43,colW,44,COLORS.panel);
          p.rect(x,top-43,2.5,44,COLORS.accent);
          p.multiline(x+8,top-10,exerciseName(ex),7.4,COLORS.text,157,2,true,8.3);
          p.text(x+8,top-32,dose(ex),6.5,true,COLORS.accent);
          p.text(x+8,top-40,rirLabel(ex)+' RIR',6.3,false,COLORS.muted);
          p.text(x+111,top-40,ex.rest?'Rest: '+formatRest(ex.rest):'Optional set',5.4,false,COLORS.muted);
        });
      });
      p.rect(27,158,541,86,COLORS.panel);
      p.text(39,226,'Key Execution & Progression Rules',9.5,true,COLORS.text);
      p.line(39,220,555,220,COLORS.line);
      RULES.forEach(function(row,i){
        const x=i===0?39:324;
        p.text(x,206,row[0],7.7,true,COLORS.accent);
        if(Array.isArray(row[1]))row[1].forEach(function(line,j){p.text(x,190-j*10,line,6.9,false,COLORS.muted);});
        else p.multiline(x,190,row[1],6.9,COLORS.muted,264,4,false,10);
      });
      p.rect(27,75,541,72,COLORS.panel2);
      p.text(39,133,'Weekly Session Volume',9.5,true,COLORS.text);
      d.forEach(function(group,i){
        const x=39+i*130;
        p.rect(x,95,122,30,COLORS.panel);
        p.text(x+5,114,'Day '+group.day,6.3,false,COLORS.soft);
        p.text(x+5,102,group.sets+' sets',8.1,true,COLORS.accent);
      });
      p.rect(39+3*130,95,122,30,COLORS.panel);
      p.text(39+3*130+5,114,'Weekly total',6.3,false,COLORS.soft);
      p.text(39+3*130+5,102,'40 sets',8.1,true,COLORS.accent);
      p.text(39,82,VOLUME_NOTE,7.6,false,COLORS.text);
      p.finish();
    }
    {
      const p=page();
      heading(p,PAGE_TWO_TITLE,MUSCLE_INTRO,2);
      days().forEach(function(group,i){
        const x=27+i*137;
        p.rect(x,706,130,47,COLORS.panel);
        p.text(x+9,735,'Day '+group.day,7.2,true,COLORS.soft);
        p.text(x+9,718,group.sets+' sets',11,true,COLORS.accent);
      });
      p.rect(438,706,130,47,COLORS.panel);
      p.text(448,735,'Weekly total',7.2,true,COLORS.soft);
      p.text(448,718,'40 sets',11,true,COLORS.accent);
      function column(x,title,rows,rowH){
        p.text(x,684,title,9.2,true,COLORS.accent);
        p.line(x,678,x+258,678,COLORS.line);
        p.text(x+7,664,'Muscle Area',6.5,true,COLORS.soft);
        p.text(x+180,664,'Weekly Exposure',5.95,true,COLORS.soft);
        rows.forEach(function(row,i){
          const top=651-i*rowH;
          p.rect(x,top-rowH+2,258,rowH-1,i%2===0?COLORS.panel:COLORS.bg);
          p.text(x+7,top-11,row[0],6.9,true,COLORS.text);
          p.multiline(x+180,top-11,row[1],6.0,COLORS.accent,68,2,true,7);
          p.multiline(x+7,top-22,row[2],6.0,COLORS.muted,242,2,false,7.1);
        });
      }
      column(27,'Primary Muscle Areas',PRIMARY,31.1);
      column(307,'Additional Areas & Details',ADDITIONAL,26.9);
      p.rect(27,57,541,76,COLORS.panel2);
      p.text(39,117,'How to Read the Muscle Doses',8.8,true,COLORS.text);
      GUIDE.forEach(function(s,i){p.text(39,107-i*9,s,6.55,false,COLORS.muted);});
      p.text(39,61,COVERAGE_NOTE,7,true,COLORS.accent);
      p.finish();
    }
    const objects=[];
    function object(value){objects.push(value);}
    object('<< /Type /Catalog /Pages 2 0 R >>');
    object('<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>');
    object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 7 0 R >>');
    object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 8 0 R >>');
    object('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    object('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    streams.forEach(function(stream){object('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');});
    let output='%PDF-1.4\n%LIFTBOOK\n',offsets=[0];
    objects.forEach(function(body,i){offsets.push(output.length);output+=(i+1)+' 0 obj\n'+body+'\nendobj\n';});
    const xref=output.length;
    output+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';
    offsets.slice(1).forEach(function(offset){output+=String(offset).padStart(10,'0')+' 00000 n \n';});
    output+='trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
    if(!/^[\x00-\x7f]*$/.test(output))throw Error('Non-ASCII PDF content');
    return output;
  }
  window.LiftbookFemalePlan={
    version:VERSION,render:render,createPdf:createPdf,
    primary:PRIMARY,additional:ADDITIONAL,guide:GUIDE,
    profile:PROFILE,rules:RULES,days:days
  };
})();