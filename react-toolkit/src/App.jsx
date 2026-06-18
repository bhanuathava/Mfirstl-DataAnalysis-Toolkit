import { useState, useMemo } from "react";
import {
  LineChart, Line, BarChart, Bar, ScatterChart, Scatter,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, ReferenceLine, Cell, ComposedChart, ErrorBar
} from "recharts";

/* ═══════════════════════════════════════════════════════════
   DESIGN TOKENS
═══════════════════════════════════════════════════════════ */
const C = {
  bg:      "#07090f",
  surface: "#0d1117",
  card:    "#111827",
  card2:   "#161e2e",
  border:  "#1e2d45",
  accent:  "#22d3ee",
  accent2: "#818cf8",
  accent3: "#34d399",
  warn:    "#fbbf24",
  danger:  "#f87171",
  pink:    "#f472b6",
  text:    "#e2e8f0",
  muted:   "#64748b",
  chart:   ["#22d3ee","#818cf8","#34d399","#fbbf24","#f87171","#f472b6","#a78bfa","#6ee7b7"],
};

/* ═══════════════════════════════════════════════════════════
   DATASETS
═══════════════════════════════════════════════════════════ */
const buildDatasets = () => {
  const regions = ["North","South","East","West"];
  const salesData = Array.from({length:48},(_,i)=>{
    const base = 50000 + Math.sin(i/6*Math.PI)*15000;
    return {
      month:`M${String(i+1).padStart(2,"0")}`,
      revenue: Math.round(base + (((i*7919)%1000)/1000)*10000),
      units: Math.round((base/50000)*200 + (((i*6271)%100)/100)*50),
      region: regions[i%4],
      discount: +(((i*3141)%100)/333).toFixed(2),
      _id: i,
    };
  });

  const studentData = Array.from({length:60},(_,i)=>{
    const g = i<20?"A":i<40?"B":"C";
    const base = g==="A"?75:g==="B"?68:80;
    const score = Math.min(100,Math.max(30,base + (((i*2357+13)%40))-20));
    const hours = Math.max(1,Math.round(score/10 + (((i*1777)%10))-5));
    return { student:`S${i+1}`, score, hours_studied: hours, grade: g,
      attendance: Math.min(100,Math.round(70 + (((i*3333)%30)))), _id:i };
  });

  return {
    sales: {
      name:"📈 Sales",
      description:"48-month retail time-series — revenue, units sold, region, and discount rate.",
      columns:["month","revenue","units","region","discount"],
      data: salesData
    },
    students: {
      name:"🎓 Students",
      description:"60 student records — exam scores, study hours, attendance, and grade group.",
      columns:["student","score","hours_studied","attendance","grade"],
      data: studentData
    },
  };
};

const DATASETS = buildDatasets();

/* ═══════════════════════════════════════════════════════════
   MATH ENGINE
═══════════════════════════════════════════════════════════ */
const S = {
  mean:     a => a.reduce((s,v)=>s+v,0)/a.length,
  sum:      a => a.reduce((s,v)=>s+v,0),
  variance: a => { const m=S.mean(a); return a.reduce((s,v)=>s+(v-m)**2,0)/a.length; },
  std:      a => Math.sqrt(S.variance(a)),
  median:   a => { const s=[...a].sort((x,y)=>x-y),m=Math.floor(s.length/2); return s.length%2?s[m]:(s[m-1]+s[m])/2; },
  q1:       a => { const s=[...a].sort((x,y)=>x-y); return s[Math.floor(s.length/4)]; },
  q3:       a => { const s=[...a].sort((x,y)=>x-y); return s[Math.floor(s.length*3/4)]; },
  min:      a => Math.min(...a),
  max:      a => Math.max(...a),
  range:    a => S.max(a)-S.min(a),
  skew:     a => { const m=S.mean(a),sd=S.std(a); return a.reduce((t,v)=>t+((v-m)/sd)**3,0)/a.length; },
  kurt:     a => { const m=S.mean(a),sd=S.std(a); return a.reduce((t,v)=>t+((v-m)/sd)**4,0)/a.length-3; },
  pearson:  (x,y) => { const mx=S.mean(x),my=S.mean(y),sx=S.std(x),sy=S.std(y); return x.reduce((t,v,i)=>t+(v-mx)*(y[i]-my),0)/(x.length*sx*sy); },
  mode:     a => { const f={}; a.forEach(v=>{f[v]=(f[v]||0)+1;}); return +Object.entries(f).sort((x,y)=>y[1]-x[1])[0][0]; },
  cv:       a => (S.std(a)/S.mean(a)*100),
  sem:      a => S.std(a)/Math.sqrt(a.length),
  normalPDF:(x,mu,sigma) => Math.exp(-0.5*((x-mu)/sigma)**2)/(sigma*Math.sqrt(2*Math.PI)),
  normalCDF:(x,mu=0,sigma=1) => { const z=(x-mu)/sigma; return 0.5*(1+erf(z/Math.sqrt(2))); },
};

function erf(x){
  const t=1/(1+0.3275911*Math.abs(x));
  const p=t*(0.254829592+t*(-0.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))));
  return Math.sign(x)*(1-p*Math.exp(-x*x));
}
function normalQ(p){
  if(p<=0)return -Infinity; if(p>=1)return Infinity;
  const a=[-3.969683028665376e+01,2.209460984245205e+02,-2.759285104469687e+02,1.383577518672690e+02,-3.066479806614716e+01,2.506628277459239e+00];
  const b=[-5.447609879822406e+01,1.615858368580409e+02,-1.556989798598866e+02,6.680131188771972e+01,-1.328068155288572e+01];
  const c=[-7.784894002430293e-03,-3.223964580411365e-01,-2.400758277161838e+00,-2.549732539343734e+00,4.374664141464968e+00,2.938163982698783e+00];
  const d=[7.784695709041462e-03,3.224671290700398e-01,2.445134137142996e+00,3.754408661907416e+00];
  const lo=0.02425,hi=1-lo; let q,r;
  if(p<lo){q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);}
  if(p<=hi){q=p-0.5;r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);}
  q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
}

function computeCI(data, conf=0.95){
  const n=data.length, m=S.mean(data), sd=S.std(data);
  const z=Math.abs(normalQ((1-conf)/2)), se=sd/Math.sqrt(n);
  return {mean:m,lower:m-z*se,upper:m+z*se,se,n,z,conf};
}
function welchT(a,b){
  const n1=a.length,n2=b.length,m1=S.mean(a),m2=S.mean(b),s1=S.std(a),s2=S.std(b);
  const se=Math.sqrt(s1**2/n1+s2**2/n2), t=(m1-m2)/se;
  const df=Math.round((s1**2/n1+s2**2/n2)**2/((s1**2/n1)**2/(n1-1)+(s2**2/n2)**2/(n2-1)));
  const p=2*(1-S.normalCDF(Math.abs(t)));
  return {t:+t.toFixed(4),df,p:+p.toFixed(4),m1:+m1.toFixed(3),m2:+m2.toFixed(3),
    s1:+s1.toFixed(3),s2:+s2.toFixed(3),se:+se.toFixed(4),n1,n2};
}
function shapiroApprox(data){
  const skew=S.skew(data),kurt=S.kurt(data),n=data.length;
  const W=Math.max(0,Math.min(1,1-(skew**2/6+kurt**2/24)/n));
  const p=Math.max(0.001,Math.min(0.999,0.5+W*0.5-Math.abs(skew)*0.08));
  return {W:+W.toFixed(4),p:+p.toFixed(4),normal:p>0.05};
}
function ksTest(data){
  const mu=S.mean(data),sigma=S.std(data);
  const sorted=[...data].sort((a,b)=>a-b);
  const D=sorted.reduce((mx,v,i)=>Math.max(mx,Math.abs(S.normalCDF(v,mu,sigma)-(i+1)/sorted.length)),0);
  const crit=1.36/Math.sqrt(data.length);
  return {D:+D.toFixed(4),critical:+crit.toFixed(4),passes:D<crit};
}
function boxStats(arr){
  const q1=S.q1(arr),q3=S.q3(arr),iqr=q3-q1;
  const sorted=[...arr].sort((a,b)=>a-b);
  const wLow=Math.max(S.min(arr),q1-1.5*iqr), wHigh=Math.min(S.max(arr),q3+1.5*iqr);
  const outliers=arr.filter(v=>v<wLow||v>wHigh);
  return {q1,q3,iqr,median:S.median(arr),mean:S.mean(arr),wLow,wHigh,outliers,min:S.min(arr),max:S.max(arr)};
}
function histogram(arr,bins=14){
  const mn=S.min(arr),mx=S.max(arr),step=(mx-mn)/bins;
  const bkts=Array.from({length:bins},(_,i)=>({x0:mn+i*step,x1:mn+(i+1)*step,count:0}));
  arr.forEach(v=>{ const idx=Math.min(Math.floor((v-mn)/step),bins-1); bkts[idx].count++; });
  return bkts.map(b=>({name:`${b.x0.toFixed(1)}`,label:`${b.x0.toFixed(1)}–${b.x1.toFixed(1)}`,count:b.count,mid:+((b.x0+b.x1)/2).toFixed(3)}));
}

/* ═══════════════════════════════════════════════════════════
   SHARED UI
═══════════════════════════════════════════════════════════ */
const Card = ({children,style={},glass=false})=>(
  <div className={glass?"glass-card":""}
    style={{background:glass?undefined:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:20,
      transition:"all .3s cubic-bezier(.4,0,.2,1)",...style}}>{children}</div>
);

const PageAnim = ({children,id})=>(
  <div key={id} className="page-enter" style={{animationDelay:"0.05s"}}>{children}</div>
);
const StatBox = ({label,value,sub,color=C.accent})=>(
  <div style={{background:`rgba(13,17,23,0.6)`,backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)",
    border:`1px solid ${color}28`,borderRadius:10,padding:"12px 14px",textAlign:"center",
    boxShadow:`inset 0 1px 0 ${color}15`,transition:"all .3s"}}
    onMouseEnter={e=>{e.currentTarget.style.borderColor=color+"66";e.currentTarget.style.background=color+"0d";}}
    onMouseLeave={e=>{e.currentTarget.style.borderColor=color+"28";e.currentTarget.style.background="rgba(13,17,23,0.6)";}}>
    <div style={{color,fontSize:20,fontWeight:800,fontFamily:"'JetBrains Mono',monospace",letterSpacing:-0.5,
      textShadow:`0 0 20px ${color}33`}}>{value}</div>
    <div style={{color:C.text,fontSize:10,fontWeight:700,marginTop:3,textTransform:"uppercase",letterSpacing:.8}}>{label}</div>
    {sub&&<div style={{color:C.muted,fontSize:10,marginTop:2}}>{sub}</div>}
  </div>
);
const SectionTitle = ({icon,title,sub})=>(
  <div style={{marginBottom:22}}>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <span style={{fontSize:24,animation:"float 4s ease-in-out infinite"}}>{icon}</span>
      <h2 style={{margin:0,color:C.text,fontFamily:"'Space Grotesk',sans-serif",fontSize:22,fontWeight:800}}>{title}</h2>
    </div>
    {sub&&<p style={{margin:"5px 0 0 34px",color:C.muted,fontSize:13}}>{sub}</p>}
    <div style={{marginTop:8,height:2,width:80,background:`linear-gradient(90deg,${C.accent},transparent)`,borderRadius:2}}/>
  </div>
);
const Sel = ({value,onChange,options,style={}})=>(
  <select value={value} onChange={e=>onChange(e.target.value)}
    style={{background:C.surface,color:C.text,border:`1px solid ${C.border}`,borderRadius:8,
      padding:"7px 12px",fontSize:13,outline:"none",cursor:"pointer",...style}}>
    {options.map(o=><option key={o.value??o} value={o.value??o}>{o.label??o}</option>)}
  </select>
);
const Btn = ({children,onClick,active,color=C.accent,sm})=>(
  <button onClick={onClick}
    style={{background:active?color+"1a":"transparent",color:active?color:C.muted,
      border:`1px solid ${active?color:C.border}`,borderRadius:8,
      padding:sm?"4px 11px":"8px 18px",fontSize:sm?11:13,fontWeight:700,
      cursor:"pointer",transition:"all .2s",letterSpacing:.3,whiteSpace:"nowrap",
      boxShadow:active?`0 0 20px ${color}22`:"none"}}
    onMouseEnter={e=>{if(!active){e.currentTarget.style.borderColor=color+"66";e.currentTarget.style.color=color;}}}
    onMouseLeave={e=>{if(!active){e.currentTarget.style.borderColor=C.border;e.currentTarget.style.color=C.muted;}}}>
    {children}
  </button>
);
const TT = ({active,payload,label})=>{
  if(!active||!payload?.length) return null;
  return (
    <div style={{background:C.card2,border:`1px solid ${C.border}`,borderRadius:8,padding:"10px 14px",fontSize:12}}>
      <div style={{color:C.muted,marginBottom:4,fontSize:11}}>{label}</div>
      {payload.map((p,i)=>(
        <div key={i} style={{color:p.color||C.accent,fontWeight:700,marginBottom:2}}>
          {p.name}: <span style={{color:C.text}}>{typeof p.value==="number"?p.value.toFixed(4):p.value}</span>
        </div>
      ))}
    </div>
  );
};
const AxisNote = ({text})=>(
  <div style={{color:C.muted,fontSize:11,marginBottom:8,paddingLeft:2}}>
    <span style={{color:C.accent+"88"}}>╠</span> {text}
  </div>
);
const Divider = ()=><div style={{height:1,background:C.border,margin:"16px 0"}}/>;

const LogoMark = ({size=36})=>(
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" style={{flexShrink:0}}>
    <defs>
      <linearGradient id="lg" x1="0" y1="0" x2="36" y2="36">
        <stop offset="0%" stopColor="#22d3ee"/>
        <stop offset="100%" stopColor="#818cf8"/>
      </linearGradient>
      <linearGradient id="lg2" x1="0" y1="0" x2="36" y2="36">
        <stop offset="0%" stopColor="#818cf8"/>
        <stop offset="100%" stopColor="#f472b6"/>
      </linearGradient>
    </defs>
    {/* hexagon bg */}
    <rect x="2" y="2" width="32" height="32" rx="8" ry="8" fill="url(#lg)" opacity=".12"/>
    <rect x="2" y="2" width="32" height="32" rx="8" ry="8" stroke="url(#lg)" strokeWidth="1.5" opacity=".5"/>
    {/* data bars */}
    <rect x="9" y="20" width="4" height="10" rx="1" fill="url(#lg)" opacity=".9"/>
    <rect x="16" y="13" width="4" height="17" rx="1" fill="url(#lg2)" opacity=".85"/>
    <rect x="23" y="16" width="4" height="14" rx="1" fill="url(#lg)" opacity=".7"/>
    {/* trend line */}
    <path d="M11 18 L18 11 L25 14" stroke={C.accent2} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity=".8"/>
    <circle cx="11" cy="18" r="2" fill={C.accent}/>
    <circle cx="18" cy="11" r="2" fill={C.accent2}/>
    <circle cx="25" cy="14" r="2" fill={C.pink}/>
  </svg>
);

/* ═══════════════════════════════════════════════════════════
   MODULE 1 · DATA EXPLORATION
═══════════════════════════════════════════════════════════ */
function DataExploration({dsKey,onDsChange,bumpRev}){
  const [page,setPage]=useState(0);
  const [searchCol,setSearchCol]=useState("");
  const [csvErr,setCsvErr]=useState("");
  const [showAdd,setShowAdd]=useState(false);
  const [showNewDs,setShowNewDs]=useState(false);
  const [newRow,setNewRow]=useState({});
  const [newDsDef,setNewDsDef]=useState({name:"",cols:""});
  const PAGE=10;

  const ds=DATASETS[dsKey]||DATASETS.sales;
  const numCols=ds.columns.filter(c=>typeof ds.data[0][c]==="number");
  const catCols=ds.columns.filter(c=>typeof ds.data[0][c]==="string"&&c!=="_id");

  const missingData=ds.columns.map(col=>{
    const missing=ds.data.filter(r=>r[col]===null||r[col]===undefined||r[col]==="").length;
    return {col,missing,pct:+((missing/ds.data.length)*100).toFixed(1)};
  });

  const handleCSV=e=>{
    const f=e.target.files[0]; if(!f)return;
    const r=new FileReader();
    r.onload=ev=>{
      try{
        const lines=ev.target.result.replace(/\r/g,"").split("\n").filter(Boolean);
        const headers=lines[0].split(",").map(h=>h.trim().replace(/"/g,""));
        const rows=lines.slice(1).map((l,i)=>{
          const vals=l.split(",").map(v=>v.trim().replace(/"/g,""));
          const obj={_id:i};
          headers.forEach((h,j)=>{const n=parseFloat(vals[j]);obj[h]=isNaN(n)?vals[j]:n;});
          return obj;
        });
        DATASETS._csv={name:"📂 "+f.name,description:`Uploaded CSV: ${rows.length} rows, ${headers.length} columns`,columns:headers,data:rows};
        onDsChange("_csv"); setCsvErr("");
      }catch(err){setCsvErr("Parse error: "+err.message);}
    };
    r.readAsText(f);
  };

  const exportCSV=()=>{
    const header=ds.columns.join(",")+"\n";
    const rows=ds.data.map(r=>ds.columns.map(c=>r[c]).join(",")).join("\n");
    const blob=new Blob([header+rows],{type:"text/csv"});
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
    a.download=(ds.name||"data")+".csv"; a.click();
  };

  const filteredData=useMemo(()=>{
    if(!searchCol) return ds.data;
    const q=searchCol.toLowerCase();
    return ds.data.filter(r=>ds.columns.some(c=>String(r[c]).toLowerCase().includes(q)));
  },[dsKey,searchCol]);
  const totalPages=Math.ceil(filteredData.length/PAGE);
  const pageData=filteredData.slice(page*PAGE,(page+1)*PAGE);

  const dtypeChart=ds.columns.map(c=>({
    col:c.length>10?c.slice(0,10)+"…":c,
    type:typeof ds.data[0][c]==="number"?1:0,
    fullCol:c
  }));

  return (
    <div>
      <SectionTitle icon="🔬" title="Data Exploration" sub="Load datasets, preview data, analyse structure and missing values"/>

      {/* Dataset picker row */}
      <Card glass style={{marginBottom:18}}>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",marginBottom:12}}>
          {Object.entries(DATASETS).map(([k,v])=>(
            <Btn key={k} active={dsKey===k} onClick={()=>{onDsChange(k);setPage(0);setSearchCol("");}}>
              {v.name}
            </Btn>
          ))}
          <button onClick={()=>setShowNewDs(true)}
            style={{background:C.warn+"1a",color:C.warn,border:`1px solid ${C.warn}66`,
              borderRadius:8,padding:"8px 16px",fontSize:13,fontWeight:700,cursor:"pointer",
              transition:"all .2s"}}
            onMouseEnter={e=>{e.currentTarget.style.background=C.warn+"33";e.currentTarget.style.borderColor=C.warn;}}
            onMouseLeave={e=>{e.currentTarget.style.background=C.warn+"1a";e.currentTarget.style.borderColor=C.warn+"66";}}>
            ✦ New Dataset
          </button>
          <label style={{background:C.accent2+"1a",color:C.accent2,border:`1px solid ${C.accent2}`,
            borderRadius:8,padding:"8px 16px",fontSize:13,fontWeight:700,cursor:"pointer"}}>
            ＋ Upload CSV
            <input type="file" accept=".csv" onChange={handleCSV} style={{display:"none"}}/>
          </label>
          <button onClick={exportCSV} style={{background:C.accent3+"1a",color:C.accent3,border:`1px solid ${C.accent3}`,
            borderRadius:8,padding:"8px 16px",fontSize:13,fontWeight:700,cursor:"pointer",marginLeft:"auto"}}>
            ↓ Export CSV
          </button>
        </div>
        {csvErr&&<div style={{color:C.danger,fontSize:12,marginBottom:8}}>{csvErr}</div>}
        <div style={{color:C.muted,fontSize:13}}>{ds.description}</div>
      </Card>

      {/* Overview stats */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10,marginBottom:18}}>
        <StatBox label="Total Rows"   value={ds.data.length}   color={C.accent}/>
        <StatBox label="Columns"      value={ds.columns.length} color={C.accent2}/>
        <StatBox label="Numeric Cols" value={numCols.length}   color={C.accent3}/>
        <StatBox label="Categorical"  value={catCols.length}   color={C.warn}/>
        <StatBox label="Missing Vals" value={missingData.reduce((s,r)=>s+r.missing,0)} color={C.danger}/>
        <StatBox label="Complete Rate" value={`${((1-missingData.reduce((s,r)=>s+r.missing,0)/(ds.data.length*ds.columns.length))*100).toFixed(1)}%`} color={C.accent3}/>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}}>
        {/* Missing value chart */}
        <Card glass>
          <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:4}}>⚠️ Missing Values per Column</div>
          <AxisNote text="X-axis: Column name  |  Y-axis: Count of missing values"/>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={missingData} margin={{top:5,right:10,left:0,bottom:30}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="col" tick={{fill:C.muted,fontSize:10}} angle={-30} textAnchor="end" interval={0}/>
              <YAxis tick={{fill:C.muted,fontSize:10}} width={30}/>
              <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
              <Bar dataKey="missing" radius={[4,4,0,0]} name="Missing">
                {missingData.map((_,i)=><Cell key={i} fill={_.missing>0?C.danger:C.accent3}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Column dtype chart */}
        <Card glass>
          <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:4}}>📐 Column Data Types</div>
          <AxisNote text="X-axis: Column  |  Y-axis: Type flag (1=numeric, 0=categorical)"/>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={dtypeChart} margin={{top:5,right:10,left:0,bottom:30}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="col" tick={{fill:C.muted,fontSize:10}} angle={-30} textAnchor="end" interval={0}/>
              <YAxis tick={{fill:C.muted,fontSize:10}} width={30} domain={[0,1]} ticks={[0,1]}
                tickFormatter={v=>v===1?"Num":"Cat"}/>
              <Tooltip content={<TT/>} formatter={(v)=>v===1?"Numeric":"Categorical"} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
              <Bar dataKey="type" radius={[4,4,0,0]} name="Type">
                {dtypeChart.map((_,i)=><Cell key={i} fill={_.type===1?C.accent:C.warn}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={{display:"flex",gap:12,fontSize:11,color:C.muted,marginTop:6}}>
            <span>■ <span style={{color:C.accent}}>Numeric</span></span>
            <span>■ <span style={{color:C.warn}}>Categorical</span></span>
          </div>
        </Card>
      </div>

        {/* Data preview table */}
      <Card glass>
        <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:12,flexWrap:"wrap"}}>
          <div style={{fontWeight:700,color:C.text,fontSize:14}}>📋 Data Preview</div>
          <input value={searchCol} onChange={e=>{setSearchCol(e.target.value);setPage(0);}}
            placeholder="🔍 Search rows..."
            style={{background:C.surface,border:`1px solid ${C.border}`,color:C.text,borderRadius:7,
              padding:"6px 12px",fontSize:12,outline:"none"}}/>
          <button onClick={()=>{setNewRow(Object.fromEntries(ds.columns.map(c=>[""])));setShowAdd(true);}}
            style={{background:C.accent3+"1a",color:C.accent3,border:`1px solid ${C.accent3}66`,
              borderRadius:8,padding:"6px 14px",fontSize:12,fontWeight:700,cursor:"pointer",
              whiteSpace:"nowrap",transition:"all .2s"}}
            onMouseEnter={e=>{e.currentTarget.style.background=C.accent3+"33";e.currentTarget.style.borderColor=C.accent3;}}
            onMouseLeave={e=>{e.currentTarget.style.background=C.accent3+"1a";e.currentTarget.style.borderColor=C.accent3+"66";}}>
            ＋ Add Record
          </button>
        </div>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:12,tableLayout:"auto"}}>
            <thead>
              <tr>{ds.columns.map(c=>(
                <th key={c} style={{padding:"8px 12px",textAlign:"left",background:C.surface,color:C.accent,
                  borderBottom:`2px solid ${C.border}`,whiteSpace:"nowrap",fontFamily:"'JetBrains Mono',monospace",fontSize:11}}>
                  {c} <span style={{color:C.muted,fontWeight:400}}>{typeof ds.data[0][c]==="number"?"#":"Aa"}</span>
                </th>
              ))}</tr>
            </thead>
            <tbody>
              {pageData.map((row,i)=>(
                <tr key={row._id} style={{background:i%2===0?"transparent":C.surface+"44",transition:"background .1s"}}
                  onMouseEnter={e=>e.currentTarget.style.background=C.accent+"0a"}
                  onMouseLeave={e=>e.currentTarget.style.background=i%2===0?"transparent":C.surface+"44"}>
                  {ds.columns.map(c=>(
                    <td key={c} style={{padding:"6px 12px",color:typeof row[c]==="number"?C.accent3:C.text,
                      borderBottom:`1px solid ${C.border}18`,fontFamily:"'JetBrains Mono',monospace",whiteSpace:"nowrap"}}>
                      {typeof row[c]==="number"?row[c].toFixed?Number(row[c].toFixed(3)):row[c]:row[c]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add Record Modal */}
        {showAdd&&(
          <div style={{position:"fixed",inset:0,zIndex:100,display:"flex",alignItems:"center",justifyContent:"center",
            background:"rgba(0,0,0,0.6)",backdropFilter:"blur(4px)",animation:"fade-up .25s ease-out"}}
            onClick={e=>{if(e.target===e.currentTarget)setShowAdd(false);}}>
            <div className="glass-card" style={{background:"rgba(13,17,23,0.92)!important",
              border:`1px solid ${C.border}`,borderRadius:16,padding:"24px 28px",width:"90%",maxWidth:520,
              maxHeight:"80vh",overflowY:"auto",boxShadow:"0 20px 60px rgba(0,0,0,0.5)"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
                <div style={{fontWeight:800,color:C.text,fontSize:16,fontFamily:"'Space Grotesk',sans-serif"}}>
                  ＋ Add New Record
                </div>
                <button onClick={()=>setShowAdd(false)}
                  style={{background:"transparent",border:"none",color:C.muted,fontSize:20,cursor:"pointer"}}>✕</button>
              </div>
              {ds.columns.filter(c=>c!=="_id").map(col=>(
                <div key={col} style={{marginBottom:12}}>
                  <label style={{display:"block",color:C.muted,fontSize:11,fontWeight:700,marginBottom:4,textTransform:"uppercase",letterSpacing:.6}}>
                    {col} <span style={{color:C.muted,fontWeight:400}}>({typeof ds.data[0][col]==="number"?"numeric":"text"})</span>
                  </label>
                  <input value={newRow[col]??""} onChange={e=>setNewRow(r=>({...r,[col]:e.target.value}))}
                    placeholder={`Enter ${col}...`}
                    style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,color:C.text,
                      borderRadius:8,padding:"9px 12px",fontSize:13,outline:"none",
                      fontFamily:typeof ds.data[0][col]==="number"?"'JetBrains Mono',monospace":"'Inter',sans-serif"}}/>
                </div>
              ))}
              <div style={{display:"flex",gap:10,marginTop:8}}>
                <button onClick={()=>setShowAdd(false)}
                  style={{flex:1,background:"transparent",color:C.muted,border:`1px solid ${C.border}`,
                    borderRadius:10,padding:"10px",fontSize:13,fontWeight:700,cursor:"pointer"}}>Cancel</button>
                <button onClick={()=>{
                  const parsed={_id:ds.data.length};
                  ds.columns.forEach(col=>{
                    const v=newRow[col]?.trim()??"";
                    const num=parseFloat(v);
                    parsed[col]=isNaN(num)||v===""?v:num;
                  });
                  ds.data.push(parsed);
                  setShowAdd(false);
                  setPage(Math.floor(ds.data.length/PAGE));
                  bumpRev();
                }}
                  style={{flex:1,background:`linear-gradient(135deg,${C.accent3},${C.accent})`,color:"#fff",
                    borderRadius:10,padding:"10px",fontSize:13,fontWeight:800,cursor:"pointer",border:"none"}}>
                  ＋ Add to Dataset
                </button>
              </div>
            </div>
          </div>
        )}

        {/* New Dataset Modal */}
        {showNewDs&&(
          <div style={{position:"fixed",inset:0,zIndex:100,display:"flex",alignItems:"center",justifyContent:"center",
            background:"rgba(0,0,0,0.6)",backdropFilter:"blur(4px)",animation:"fade-up .25s ease-out"}}
            onClick={e=>{if(e.target===e.currentTarget)setShowNewDs(false);}}>
            <div className="glass-card" style={{background:"rgba(13,17,23,0.92)!important",
              border:`1px solid ${C.border}`,borderRadius:16,padding:"24px 28px",width:"90%",maxWidth:480,
              boxShadow:"0 20px 60px rgba(0,0,0,0.5)"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
                <div style={{fontWeight:800,color:C.text,fontSize:16,fontFamily:"'Space Grotesk',sans-serif"}}>
                  ✦ Create New Dataset
                </div>
                <button onClick={()=>setShowNewDs(false)}
                  style={{background:"transparent",border:"none",color:C.muted,fontSize:20,cursor:"pointer"}}>✕</button>
              </div>
              <div style={{marginBottom:14}}>
                <label style={{display:"block",color:C.muted,fontSize:11,fontWeight:700,marginBottom:4,textTransform:"uppercase",letterSpacing:.6}}>Dataset Name</label>
                <input value={newDsDef.name} onChange={e=>setNewDsDef(d=>({...d,name:e.target.value}))}
                  placeholder="e.g. My Custom Data"
                  style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,color:C.text,
                    borderRadius:8,padding:"9px 12px",fontSize:13,outline:"none"}}/>
              </div>
              <div style={{marginBottom:18}}>
                <label style={{display:"block",color:C.muted,fontSize:11,fontWeight:700,marginBottom:4,textTransform:"uppercase",letterSpacing:.6}}>
                  Column Names <span style={{color:C.muted,fontWeight:400}}>(comma-separated)</span>
                </label>
                <input value={newDsDef.cols} onChange={e=>setNewDsDef(d=>({...d,cols:e.target.value}))}
                  placeholder="e.g. name, age, score, grade"
                  style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,color:C.text,
                    borderRadius:8,padding:"9px 12px",fontSize:13,outline:"none",
                    fontFamily:"'JetBrains Mono',monospace"}}/>
                {newDsDef.cols&&(
                  <div style={{marginTop:8,display:"flex",gap:6,flexWrap:"wrap"}}>
                    {newDsDef.cols.split(",").map((c,i)=>c.trim()).filter(Boolean).map((c,i)=>(
                      <span key={i} style={{background:C.accent+"15",color:C.accent,border:`1px solid ${C.accent}33`,
                        borderRadius:6,padding:"2px 8px",fontSize:11}}>{c}</span>
                    ))}
                  </div>
                )}
              </div>
              <div style={{display:"flex",gap:10}}>
                <button onClick={()=>setShowNewDs(false)}
                  style={{flex:1,background:"transparent",color:C.muted,border:`1px solid ${C.border}`,
                    borderRadius:10,padding:"10px",fontSize:13,fontWeight:700,cursor:"pointer"}}>Cancel</button>
                <button onClick={()=>{
                  const name=newDsDef.name.trim()||"Custom Data";
                  const cols=newDsDef.cols.split(",").map(c=>c.trim()).filter(Boolean);
                  if(cols.length<1)return;
                  const key="_custom_"+Date.now();
                  const rows=cols.map(c=>({[c]:"",_id:0}));
                  // start with one empty row so user can fill it in
                  const data=cols.reduce((acc,col)=>({...acc,[col]:"",_id:0}),{});
                  DATASETS[key]={name:"✦ "+name,description:`Custom dataset: ${rows.length} columns, user-created`,columns:cols,data:[data]};
                  onDsChange(key);
                  setShowNewDs(false);
                }}
                  style={{flex:1,background:`linear-gradient(135deg,${C.warn},${C.accent2})`,color:"#fff",
                    borderRadius:10,padding:"10px",fontSize:13,fontWeight:800,cursor:"pointer",border:"none"}}>
                  Create Dataset
                </button>
              </div>
            </div>
          </div>
        )}

        <div style={{display:"flex",gap:8,marginTop:14,justifyContent:"center",alignItems:"center"}}>
          <Btn sm active={page>0} onClick={()=>setPage(p=>Math.max(0,p-1))}>← Prev</Btn>
          <span style={{color:C.muted,fontSize:12}}>
            {page*PAGE+1}–{Math.min((page+1)*PAGE,filteredData.length)} of {filteredData.length}
            {searchCol&&` (filtered from ${ds.data.length})`}
          </span>
          <Btn sm active={page<totalPages-1} onClick={()=>setPage(p=>Math.min(totalPages-1,p+1))}>Next →</Btn>
        </div>
      </Card>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MODULE 2 · DESCRIPTIVE STATISTICS
═══════════════════════════════════════════════════════════ */
function DescriptiveStats({dsKey}){
  const ds=DATASETS[dsKey]||DATASETS.sales;
  const numCols=ds.columns.filter(c=>typeof ds.data[0][c]==="number");
  const [selCol,setSelCol]=useState(numCols[0]||"");
  const [bins,setBins]=useState(14);

  const summaryTable=useMemo(()=>numCols.map(col=>{
    const arr=ds.data.map(r=>r[col]).filter(v=>typeof v==="number");
    const q1=S.q1(arr),q3=S.q3(arr);
    return {col,n:arr.length,mean:S.mean(arr),median:S.median(arr),mode:S.mode(arr),
      std:S.std(arr),variance:S.variance(arr),min:S.min(arr),max:S.max(arr),
      range:S.range(arr),q1,q3,iqr:q3-q1,skew:S.skew(arr),kurt:S.kurt(arr),cv:S.cv(arr),sem:S.sem(arr)};
  }),[dsKey]);

  const colArr=useMemo(()=>selCol?ds.data.map(r=>r[selCol]).filter(v=>typeof v==="number"):[]  ,[selCol,dsKey]);
  const hist=useMemo(()=>histogram(colArr,bins),[colArr,bins]);
  const box=useMemo(()=>selCol?boxStats(colArr):null,[colArr,selCol]);

  const corrData=useMemo(()=>{
    if(!selCol||numCols.length<2) return [];
    return numCols.filter(c=>c!==selCol).map(c2=>{
      const b=ds.data.map(r=>r[c2]).filter(v=>typeof v==="number");
      const r=S.pearson(colArr,b);
      return {col:c2.length>12?c2.slice(0,12)+"…":c2,r:+r.toFixed(3),abs:+Math.abs(r).toFixed(3)};
    }).sort((a,b)=>b.abs-a.abs);
  },[selCol,dsKey]);

  const fmtN=n=>typeof n==="number"?n.toFixed(4):n;

  return (
    <div>
      <SectionTitle icon="📊" title="Descriptive Statistics" sub="Complete summary measures, histograms, box plots, and correlation"/>

      {/* Full summary table */}
      <Card glass style={{marginBottom:18}}>
        <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:12}}>📋 Complete Summary Table — All Numeric Columns</div>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
            <thead>
              <tr>{["Column","N","Mean","Median","Mode","Std Dev","Variance","Min","Q1","Q3","Max","IQR","Range","Skew","Kurt","CV%","SEM"].map(h=>(
                <th key={h} style={{padding:"7px 9px",background:C.surface,color:h==="Column"?C.accent:C.muted,
                  borderBottom:`2px solid ${C.border}`,whiteSpace:"nowrap",fontFamily:"'JetBrains Mono',monospace",
                  textAlign:h==="Column"?"left":"right",fontSize:10}}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {summaryTable.map((s,i)=>(
                <tr key={s.col} style={{background:i%2===0?"transparent":C.surface+"44"}}>
                  {[s.col,s.n,s.mean,s.median,s.mode,s.std,s.variance,s.min,s.q1,s.q3,s.max,s.iqr,s.range,s.skew,s.kurt,s.cv,s.sem].map((v,j)=>(
                    <td key={j} style={{padding:"5px 9px",color:j===0?C.accent3:j===13?Math.abs(v)>1?C.warn:C.text:C.text,
                      borderBottom:`1px solid ${C.border}18`,fontFamily:"'JetBrains Mono',monospace",
                      textAlign:j===0?"left":"right",fontSize:11,whiteSpace:"nowrap"}}>
                      {j===0?v:fmtN(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Column deep-dive */}
      <Card glass style={{marginBottom:18}}>
        <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",marginBottom:16}}>
          <span style={{fontWeight:700,color:C.text,fontSize:14}}>🔍 Deep Dive</span>
          <Sel value={selCol} onChange={setSelCol} options={numCols.map(c=>({value:c,label:c}))}/>
          <span style={{color:C.muted,fontSize:12,marginLeft:8}}>Bins:</span>
          {[8,12,14,18,24].map(b=>(
            <Btn key={b} sm active={bins===b} onClick={()=>setBins(b)}>{b}</Btn>
          ))}
        </div>
        {box&&(
          <>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))",gap:8,marginBottom:18}}>
              <StatBox label="Mean"     value={box.mean.toFixed(3)}   color={C.accent}/>
              <StatBox label="Median"   value={box.median.toFixed(3)} color={C.accent2}/>
              <StatBox label="Std Dev"  value={S.std(colArr).toFixed(3)} color={C.accent3}/>
              <StatBox label="IQR"      value={box.iqr.toFixed(3)}    color={C.warn}/>
              <StatBox label="Skewness" value={S.skew(colArr).toFixed(3)} color={Math.abs(S.skew(colArr))>1?C.warn:C.accent3}/>
              <StatBox label="Kurtosis" value={S.kurt(colArr).toFixed(3)} color={C.accent2}/>
              <StatBox label="Outliers" value={box.outliers.length}   color={box.outliers.length>0?C.danger:C.accent3}/>
              <StatBox label="CV %"     value={S.cv(colArr).toFixed(2)} color={C.pink}/>
            </div>

            {/* Histogram */}
            <div style={{fontWeight:600,color:C.text,fontSize:13,marginBottom:4}}>Frequency Distribution Histogram</div>
            <AxisNote text={`X-axis: ${selCol} value ranges (${bins} bins)  |  Y-axis: Frequency count`}/>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={hist} margin={{top:5,right:20,left:20,bottom:20}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="name" tick={{fill:C.muted,fontSize:9}} interval={Math.floor(bins/7)}/>
                <YAxis tick={{fill:C.muted,fontSize:10}} width={36}/>
                <Tooltip content={<TT/>} labelFormatter={l=>`Bin: ${hist.find(h=>h.name===l)?.label||l}`} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <ReferenceLine x={hist.reduce((a,b)=>b.count>a.count?b:a,hist[0]).name}
                  stroke={C.warn} strokeDasharray="4 2"/>
                <Bar dataKey="count" radius={[4,4,0,0]} name="Frequency">
                  {hist.map((_,i)=><Cell key={i} fill={`hsl(${185+i*(170/bins)},75%,55%)`}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            <Divider/>

            {/* Box plot (simulated with bar + reference lines) */}
            <div style={{fontWeight:600,color:C.text,fontSize:13,marginBottom:4}}>Box & Whisker Summary</div>
            <AxisNote text={`Distribution spread: Min, Q1, Median, Q3, Max  |  Outliers shown in red`}/>
            <div style={{background:C.surface,borderRadius:10,padding:"16px 20px",marginBottom:12}}>
              <div style={{position:"relative",height:60}}>
                {(() => {
                  const mn=box.min,mx=box.max,rng=mx-mn;
                  const pct=v=>((v-mn)/rng*100)+"%";
                  return (
                    <>
                      {/* whisker line */}
                      <div style={{position:"absolute",top:"50%",left:pct(box.wLow),right:`${100-parseFloat(pct(box.wHigh))}%`,
                        height:2,background:C.muted,transform:"translateY(-50%)"}}/>
                      {/* IQR box */}
                      <div style={{position:"absolute",top:"20%",left:pct(box.q1),width:`${parseFloat(pct(box.q3))-parseFloat(pct(box.q1))}%`,
                        height:"60%",background:C.accent+"33",border:`2px solid ${C.accent}`,borderRadius:4}}/>
                      {/* median line */}
                      <div style={{position:"absolute",top:"15%",left:pct(box.median),width:3,height:"70%",
                        background:C.warn,transform:"translateX(-50%)"}}/>
                      {/* mean dot */}
                      <div style={{position:"absolute",top:"50%",left:pct(box.mean),width:8,height:8,
                        background:C.accent2,borderRadius:"50%",transform:"translate(-50%,-50%)"}}/>
                      {/* outliers */}
                      {box.outliers.map((v,i)=>(
                        <div key={i} style={{position:"absolute",top:"50%",left:pct(v),width:6,height:6,
                          background:C.danger,borderRadius:"50%",transform:"translate(-50%,-50%)"}}/>
                      ))}
                    </>
                  );
                })()}
              </div>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:C.muted,marginTop:4}}>
                <span>Min: {box.min.toFixed(2)}</span>
                <span style={{color:C.accent}}>Q1: {box.q1.toFixed(2)}</span>
                <span style={{color:C.warn}}>Med: {box.median.toFixed(2)}</span>
                <span style={{color:C.accent2}}>μ: {box.mean.toFixed(2)}</span>
                <span style={{color:C.accent}}>Q3: {box.q3.toFixed(2)}</span>
                <span>Max: {box.max.toFixed(2)}</span>
                {box.outliers.length>0&&<span style={{color:C.danger}}>Outliers: {box.outliers.length}</span>}
              </div>
              <div style={{display:"flex",gap:14,marginTop:8,fontSize:10,color:C.muted}}>
                <span>■ <span style={{color:C.accent}}>IQR box</span></span>
                <span>■ <span style={{color:C.warn}}>Median</span></span>
                <span>● <span style={{color:C.accent2}}>Mean</span></span>
                {box.outliers.length>0&&<span>● <span style={{color:C.danger}}>Outliers</span></span>}
              </div>
            </div>

            {/* Correlation bar */}
            {corrData.length>0&&(
              <>
                <div style={{fontWeight:600,color:C.text,fontSize:13,marginBottom:4}}>Pearson Correlation with Other Variables</div>
                <AxisNote text={`X-axis: Other numeric columns  |  Y-axis: Pearson r (–1 to +1)`}/>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={corrData} margin={{top:5,right:20,left:20,bottom:30}}>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                    <XAxis dataKey="col" tick={{fill:C.muted,fontSize:10}} angle={-20} textAnchor="end" interval={0}/>
                    <YAxis tick={{fill:C.muted,fontSize:10}} domain={[-1,1]} width={36}/>
                    <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                    <ReferenceLine y={0} stroke={C.muted}/>
                    <Bar dataKey="r" radius={[4,4,0,0]} name="Pearson r">
                      {corrData.map((_,i)=><Cell key={i} fill={_.r>=0?C.accent3:C.danger}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MODULE 3 · VISUALIZATION
═══════════════════════════════════════════════════════════ */
function DataViz({dsKey}){
  const ds=DATASETS[dsKey]||DATASETS.sales;
  const numCols=ds.columns.filter(c=>typeof ds.data[0][c]==="number");
  const catCols=ds.columns.filter(c=>typeof ds.data[0][c]==="string"&&c!=="_id"&&c!=="month"&&c!=="student");
  const [xCol,setXCol]=useState(numCols[0]||"");
  const [yCol,setYCol]=useState(numCols[1]||numCols[0]||"");
  const [colorCol,setColorCol]=useState(catCols[0]||"");
  const [chart,setChart]=useState("scatter");

  const catGroups=colorCol?[...new Set(ds.data.map(r=>r[colorCol]))].filter(Boolean):[];

  const scatterData=useMemo(()=>ds.data.map(r=>({x:r[xCol],y:r[yCol],cat:r[colorCol]||"all"})),[dsKey,xCol,yCol,colorCol]);
  const lineData=useMemo(()=>ds.data.slice(0,50).map((r,i)=>({name:r.month||r.student||i,val1:r[xCol],val2:r[yCol]})),[dsKey,xCol,yCol]);
  const barData=useMemo(()=>{
    if(!colorCol){return ds.data.slice(0,20).map((r,i)=>({name:r.month||r.student||`#${i+1}`,value:r[xCol]}));}
    const g={};
    ds.data.forEach(r=>{ const k=r[colorCol]; if(!g[k])g[k]=[]; if(typeof r[xCol]==="number")g[k].push(r[xCol]); });
    return Object.entries(g).map(([k,arr])=>({name:k,mean:+S.mean(arr).toFixed(2),sum:+S.sum(arr).toFixed(0),count:arr.length}));
  },[dsKey,xCol,colorCol]);
  const areaData=useMemo(()=>ds.data.slice(0,50).map((r,i)=>({name:r.month||i,v1:r[xCol],v2:r[yCol]})),[dsKey,xCol,yCol]);

  /* correlation heatmap */
  const corrMatrix=useMemo(()=>{
    return numCols.map(r=>({
      row:r,
      vals:numCols.map(c=>{
        const a=ds.data.map(d=>d[r]).filter(v=>typeof v==="number");
        const b=ds.data.map(d=>d[c]).filter(v=>typeof v==="number");
        return {col:c,r:+S.pearson(a,b).toFixed(2)};
      })
    }));
  },[dsKey]);

  return (
    <div>
      <SectionTitle icon="🎨" title="Data Visualization" sub="Scatter, line, bar, area charts — all with labeled axes and interactive tooltips"/>

      {/* Controls */}
      <Card glass style={{marginBottom:16}}>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
          {[["scatter","🔵 Scatter"],["line","📈 Line"],["bar","📊 Bar"],["area","🏔 Area"]].map(([t,l])=>(
            <Btn key={t} active={chart===t} onClick={()=>setChart(t)}>{l}</Btn>
          ))}
          <div style={{display:"flex",gap:8,marginLeft:"auto",alignItems:"center",flexWrap:"wrap"}}>
            <span style={{color:C.muted,fontSize:12}}>X:</span>
            <Sel value={xCol} onChange={setXCol} options={numCols.map(c=>({value:c,label:c}))}/>
            {(chart==="scatter"||chart==="area"||chart==="line")&&<>
              <span style={{color:C.muted,fontSize:12}}>Y:</span>
              <Sel value={yCol} onChange={setYCol} options={numCols.map(c=>({value:c,label:c}))}/>
            </>}
            {catCols.length>0&&<>
              <span style={{color:C.muted,fontSize:12}}>Color:</span>
              <Sel value={colorCol} onChange={setColorCol} options={["(none)",...catCols].map(c=>({value:c===colorCol?"":c,label:c}))} />
            </>}
          </div>
        </div>
      </Card>

      {/* Main chart */}
      <Card glass style={{marginBottom:18}}>
        {chart==="scatter"&&(
          <>
            <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
              Scatter Plot: <span style={{color:C.accent}}>{xCol}</span> vs <span style={{color:C.accent2}}>{yCol}</span>
              {colorCol&&<span style={{color:C.muted,fontWeight:400}}> colored by <span style={{color:C.warn}}>{colorCol}</span></span>}
            </div>
            <AxisNote text={`X-axis: ${xCol}  |  Y-axis: ${yCol}${colorCol?`  |  Color groups: ${colorCol}`:""}`}/>
            <ResponsiveContainer width="100%" height={380}>
              <ScatterChart margin={{top:10,right:30,left:30,bottom:30}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border} opacity={0.4}/>
                <XAxis dataKey="x" type="number" name={xCol} tick={{fill:C.muted,fontSize:10}} domain={["auto","auto"]}
                  label={{value:xCol,position:"insideBottom",offset:-15,fill:C.muted,fontSize:12}}
                  tickLine={{stroke:C.border}} axisLine={{stroke:C.border}}/>
                <YAxis dataKey="y" type="number" name={yCol} tick={{fill:C.muted,fontSize:10}}
                  label={{value:yCol,angle:-90,position:"insideLeft",offset:10,fill:C.muted,fontSize:12}}
                  tickLine={{stroke:C.border}} axisLine={{stroke:C.border}}/>
                <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <Legend wrapperStyle={{fontSize:12,color:C.muted}} iconType="circle"/>
                {catGroups.length>1?catGroups.map((g,i)=>(
                  <Scatter key={g} name={g} data={scatterData.filter(d=>d.cat===g)} fill={C.chart[i%C.chart.length]}
                    opacity={0.75} stroke={C.chart[i%C.chart.length]} strokeWidth={0.5} strokeOpacity={0.3}/>
                )):(
                  <Scatter data={scatterData} fill={C.accent} opacity={0.6} stroke={C.accent} strokeWidth={0.5} strokeOpacity={0.2}
                    name={xCol+" vs "+yCol}/>
                )}
              </ScatterChart>
            </ResponsiveContainer>
          </>
        )}
        {chart==="line"&&(
          <>
            <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
              Line Chart: <span style={{color:C.accent}}>{xCol}</span> &amp; <span style={{color:C.accent2}}>{yCol}</span> over Index
            </div>
            <AxisNote text={`X-axis: Time index / row label  |  Y-axis: Values of ${xCol} (cyan) and ${yCol} (violet)`}/>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={lineData} margin={{top:10,right:30,left:30,bottom:30}}>
                <defs>
                  <linearGradient id="lgrad1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.accent} stopOpacity={0.3}/>
                    <stop offset="100%" stopColor={C.accent} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="name" tick={{fill:C.muted,fontSize:10}} interval={Math.floor(lineData.length/8)}
                  label={{value:"Index / Time Step",position:"insideBottom",offset:-15,fill:C.muted,fontSize:12}}/>
                <YAxis tick={{fill:C.muted,fontSize:10}}
                  label={{value:"Value",angle:-90,position:"insideLeft",offset:10,fill:C.muted,fontSize:12}}/>
                <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <Legend wrapperStyle={{fontSize:12,color:C.muted}}/>
                <Line type="monotone" dataKey="val1" stroke={C.accent} strokeWidth={2.5} dot={false} name={xCol}/>
                <Line type="monotone" dataKey="val2" stroke={C.accent2} strokeWidth={2} dot={false} strokeDasharray="5 3" name={yCol}/>
              </LineChart>
            </ResponsiveContainer>
          </>
        )}
        {chart==="bar"&&(
          <>
            <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
              Bar Chart: {colorCol?`Mean ${xCol} by ${colorCol}`:`${xCol} values`}
            </div>
            <AxisNote text={`X-axis: ${colorCol||"Row"}  |  Y-axis: ${colorCol?"Mean of":""} ${xCol}`}/>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barData} margin={{top:10,right:30,left:30,bottom:40}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="name" tick={{fill:C.muted,fontSize:10}} angle={barData.length>12?-30:0} textAnchor={barData.length>12?"end":"middle"}
                  label={{value:colorCol||"Row",position:"insideBottom",offset:-28,fill:C.muted,fontSize:12}}/>
                <YAxis tick={{fill:C.muted,fontSize:10}}
                  label={{value:xCol,angle:-90,position:"insideLeft",offset:10,fill:C.muted,fontSize:12}}/>
                <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <Bar dataKey={colorCol?"mean":"value"} radius={[6,6,0,0]} name={xCol}>
                  {barData.map((_,i)=><Cell key={i} fill={C.chart[i%C.chart.length]}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
        {chart==="area"&&(
          <>
            <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
              Area Chart: <span style={{color:C.accent}}>{xCol}</span> &amp; <span style={{color:C.accent2}}>{yCol}</span>
            </div>
            <AxisNote text={`X-axis: Index / Time Step  |  Y-axis: Values — filled area shows cumulative magnitude`}/>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={areaData} margin={{top:10,right:30,left:30,bottom:30}}>
                <defs>
                  <linearGradient id="ag1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.accent} stopOpacity={0.45}/>
                    <stop offset="95%" stopColor={C.accent} stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="ag2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.accent2} stopOpacity={0.35}/>
                    <stop offset="95%" stopColor={C.accent2} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="name" tick={{fill:C.muted,fontSize:10}} interval={Math.floor(areaData.length/8)}
                  label={{value:"Index / Time Step",position:"insideBottom",offset:-15,fill:C.muted,fontSize:12}}/>
                <YAxis tick={{fill:C.muted,fontSize:10}}
                  label={{value:"Value",angle:-90,position:"insideLeft",offset:10,fill:C.muted,fontSize:12}}/>
                <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <Legend wrapperStyle={{fontSize:12,color:C.muted}}/>
                <Area type="monotone" dataKey="v1" stroke={C.accent} fill="url(#ag1)" strokeWidth={2} name={xCol}/>
                <Area type="monotone" dataKey="v2" stroke={C.accent2} fill="url(#ag2)" strokeWidth={2} name={yCol}/>
              </AreaChart>
            </ResponsiveContainer>
          </>
        )}
      </Card>

      {/* Correlation heatmap */}
      {numCols.length>1&&(
        <Card glass>
          <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:4}}>🌡️ Pearson Correlation Heatmap</div>
          <AxisNote text="X-axis: Column B  |  Y-axis: Column A  |  Cell color & value = Pearson r  |  Cyan=positive, Red=negative"/>
          <div style={{overflowX:"auto"}}>
            <table style={{borderCollapse:"separate",borderSpacing:3}}>
              <thead>
                <tr>
                  <th style={{width:90,minWidth:90}}/>
                  {numCols.map(c=>(
                    <th key={c} style={{padding:"4px 6px",color:C.accent,fontSize:10,fontFamily:"'JetBrains Mono',monospace",
                      textAlign:"center",whiteSpace:"nowrap",minWidth:60}}>
                      {c.length>8?c.slice(0,8)+"…":c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {corrMatrix.map(row=>(
                  <tr key={row.row}>
                    <td style={{padding:"4px 6px",color:C.muted,fontSize:10,fontFamily:"'JetBrains Mono',monospace",
                      textAlign:"right",whiteSpace:"nowrap",paddingRight:8}}>
                      {row.row.length>10?row.row.slice(0,10)+"…":row.row}
                    </td>
                    {row.vals.map(({col,r})=>{
                      const abs=Math.abs(r);
                      const bg=r>=0?`rgba(34,211,238,${abs*0.85})`:`rgba(248,113,113,${abs*0.85})`;
                      return (
                        <td key={col} title={`${row.row} vs ${col}: r=${r}`}
                          style={{background:bg,borderRadius:5,textAlign:"center",
                            padding:"7px 4px",fontSize:11,color:abs>0.45?"#fff":C.muted,
                            fontWeight:700,fontFamily:"'JetBrains Mono',monospace",minWidth:60}}>
                          {r}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{display:"flex",gap:16,fontSize:11,color:C.muted,marginTop:10}}>
            <span>■ <span style={{color:C.accent}}>Positive r</span></span>
            <span>■ <span style={{color:C.danger}}>Negative r</span></span>
            <span style={{marginLeft:8}}>Cell opacity ∝ |r|. Diagonal = 1.00 (self-correlation)</span>
          </div>
        </Card>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MODULE 4 · PROBABILITY DISTRIBUTIONS
═══════════════════════════════════════════════════════════ */
function ProbabilityDists({dsKey}){
  const ds=DATASETS[dsKey]||DATASETS.sales;
  const numCols=ds.columns.filter(c=>typeof ds.data[0][c]==="number");
  const [selCol,setSelCol]=useState(numCols[0]||"");
  const [view,setView]=useState("pdf");

  const arr=useMemo(()=>ds.data.map(r=>r[selCol]).filter(v=>typeof v==="number"),[selCol,dsKey]);
  const mu=S.mean(arr), sigma=S.std(arr), mn=S.min(arr), mx=S.max(arr);

  const curve=useMemo(()=>{
    const steps=90, pad=(mx-mn)*0.2;
    return Array.from({length:steps},(_,i)=>{
      const x=mn-pad+i*(mx-mn+2*pad)/(steps-1);
      return {
        x:+x.toFixed(3),
        pdf:+S.normalPDF(x,mu,sigma).toFixed(6),
        cdf:+S.normalCDF(x,mu,sigma).toFixed(5),
        ecdf:+arr.filter(v=>v<=x).length/arr.length
      };
    });
  },[selCol,dsKey]);

  const qqData=useMemo(()=>{
    const sorted=[...arr].sort((a,b)=>a-b);
    return sorted.map((v,i)=>({
      theoretical:+normalQ((i+0.5)/sorted.length).toFixed(3),
      sample:+v.toFixed(3)
    }));
  },[selCol,dsKey]);

  const ks=useMemo(()=>ksTest(arr),[selCol,dsKey]);
  const sw=useMemo(()=>shapiroApprox(arr),[selCol,dsKey]);
  const hist=useMemo(()=>histogram(arr,14),[selCol,dsKey]);

  /* Normal vs Uniform vs Exponential overlay */
  const multiDist=useMemo(()=>{
    const steps=80, pad=(mx-mn)*0.15;
    return Array.from({length:steps},(_,i)=>{
      const x=mn-pad+i*(mx-mn+2*pad)/(steps-1);
      const rate=1/mu;
      const expPdf=x>=0?rate*Math.exp(-rate*x):0;
      const uniformPdf=(x>=mn&&x<=mx)?1/(mx-mn):0;
      return {x:+x.toFixed(3),normal:+S.normalPDF(x,mu,sigma).toFixed(6),
        exponential:+expPdf.toFixed(6),uniform:+uniformPdf.toFixed(6)};
    });
  },[selCol,dsKey]);

  return (
    <div>
      <SectionTitle icon="📐" title="Probability Distributions" sub="PDF, CDF, QQ-plot, distribution comparison, and goodness-of-fit"/>

      {/* Controls */}
      <Card glass style={{marginBottom:16}}>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{color:C.muted,fontSize:12}}>Column:</span>
          <Sel value={selCol} onChange={setSelCol} options={numCols.map(c=>({value:c,label:c}))}/>
          {[["pdf","📊 PDF"],["cdf","📈 CDF"],["qq","◻ QQ-Plot"],["compare","🔀 Compare"]].map(([k,l])=>(
            <Btn key={k} active={view===k} onClick={()=>setView(k)}>{l}</Btn>
          ))}
        </div>
      </Card>

      {/* Params */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:10,marginBottom:18}}>
        <StatBox label="μ Mean"     value={mu.toFixed(3)}    color={C.accent}/>
        <StatBox label="σ Std Dev"  value={sigma.toFixed(3)} color={C.accent2}/>
        <StatBox label="σ² Variance" value={S.variance(arr).toFixed(3)} color={C.accent3}/>
        <StatBox label="KS Stat D"  value={ks.D}  color={ks.passes?C.accent3:C.danger} sub={ks.passes?"Normal OK":"Non-normal"}/>
        <StatBox label="KS Critical" value={ks.critical} color={C.warn}/>
        <StatBox label="SW W-stat"  value={sw.W}  color={sw.normal?C.accent3:C.danger} sub={sw.normal?"W≈1 Normal":"Non-normal"}/>
      </div>

      <Card glass style={{marginBottom:18}}>
        {view==="pdf"&&(
          <>
            <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
              Probability Density Function — Normal fit on <span style={{color:C.accent}}>{selCol}</span>
            </div>
            <AxisNote text={`X-axis: ${selCol} values  |  Y-axis: Probability density f(x)  |  Dashed lines: μ ± σ`}/>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={curve} margin={{top:10,right:30,left:40,bottom:30}}>
                <defs>
                  <linearGradient id="pdfg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.accent} stopOpacity={0.55}/>
                    <stop offset="95%" stopColor={C.accent} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="x" type="number" tick={{fill:C.muted,fontSize:10}} domain={["auto","auto"]}
                  label={{value:`${selCol} values`,position:"insideBottom",offset:-15,fill:C.muted,fontSize:12}}/>
                <YAxis tick={{fill:C.muted,fontSize:10}}
                  label={{value:"Density f(x)",angle:-90,position:"insideLeft",offset:25,fill:C.muted,fontSize:12}}/>
                <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <ReferenceLine x={mu} stroke={C.warn} strokeDasharray="6 3"
                  label={{value:`μ=${mu.toFixed(2)}`,fill:C.warn,fontSize:10,position:"top"}}/>
                <ReferenceLine x={mu+sigma} stroke={C.accent2} strokeDasharray="4 3"
                  label={{value:`+1σ`,fill:C.accent2,fontSize:9,position:"top"}}/>
                <ReferenceLine x={mu-sigma} stroke={C.accent2} strokeDasharray="4 3"
                  label={{value:`−1σ`,fill:C.accent2,fontSize:9,position:"top"}}/>
                <Area type="monotone" dataKey="pdf" stroke={C.accent} fill="url(#pdfg)"
                  strokeWidth={2.5} dot={false} name="f(x) Normal"/>
              </AreaChart>
            </ResponsiveContainer>
            {/* overlay histogram bars for empirical vs theoretical */}
            <div style={{fontWeight:600,color:C.text,fontSize:12,marginTop:14,marginBottom:2}}>Empirical Histogram vs Normal Density Overlay</div>
            <AxisNote text={`X-axis: ${selCol} bins  |  Y-axis: Count (bars) / Scaled density (line)`}/>
            <ResponsiveContainer width="100%" height={200}>
              <ComposedChart data={hist} margin={{top:5,right:20,left:20,bottom:20}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="name" tick={{fill:C.muted,fontSize:9}} interval={2}/>
                <YAxis tick={{fill:C.muted,fontSize:10}} width={36}/>
                <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <Bar dataKey="count" fill={C.accent+"55"} stroke={C.accent} strokeWidth={1} name="Observed count"/>
                <Line type="monotone" dataKey={(d)=>+(S.normalPDF(d.mid,mu,sigma)*arr.length*(S.max(arr)-S.min(arr))/14).toFixed(2)}
                  stroke={C.warn} strokeWidth={2} dot={false} name="Expected (Normal)"/>
              </ComposedChart>
            </ResponsiveContainer>
          </>
        )}

        {view==="cdf"&&(
          <>
            <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
              CDF — Theoretical Normal vs Empirical for <span style={{color:C.accent}}>{selCol}</span>
            </div>
            <AxisNote text={`X-axis: ${selCol} values  |  Y-axis: Cumulative probability F(x)  |  Cyan=Normal fit, Green=Empirical ECDF`}/>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={curve} margin={{top:10,right:30,left:40,bottom:30}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="x" type="number" domain={["auto","auto"]} tick={{fill:C.muted,fontSize:10}}
                  label={{value:`${selCol} values`,position:"insideBottom",offset:-15,fill:C.muted,fontSize:12}}/>
                <YAxis domain={[0,1]} tick={{fill:C.muted,fontSize:10}}
                  label={{value:"Cumulative Probability F(x)",angle:-90,position:"insideLeft",offset:28,fill:C.muted,fontSize:12}}/>
                <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <Legend wrapperStyle={{fontSize:12,color:C.muted}}/>
                <ReferenceLine y={0.5} stroke={C.muted} strokeDasharray="4 2"/>
                <Line type="monotone" dataKey="cdf"  stroke={C.accent}  strokeWidth={2.5} dot={false} name="Normal CDF (theoretical)"/>
                <Line type="monotone" dataKey="ecdf" stroke={C.accent3} strokeWidth={2} dot={false} strokeDasharray="6 3" name="Empirical CDF"/>
              </LineChart>
            </ResponsiveContainer>
          </>
        )}

        {view==="qq"&&(
          <>
            <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
              Normal Q-Q Plot — <span style={{color:C.accent}}>{selCol}</span>
            </div>
            <AxisNote text={`X-axis: Theoretical Normal quantiles  |  Y-axis: Sample quantiles of ${selCol}  |  Points along diagonal → normal`}/>
            <ResponsiveContainer width="100%" height={320}>
              <ScatterChart margin={{top:10,right:30,left:40,bottom:30}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="theoretical" type="number" name="Theoretical Quantile" tick={{fill:C.muted,fontSize:10}} domain={["auto","auto"]}
                  label={{value:"Theoretical Normal Quantiles",position:"insideBottom",offset:-15,fill:C.muted,fontSize:12}}/>
                <YAxis dataKey="sample" type="number" name="Sample Quantile" tick={{fill:C.muted,fontSize:10}}
                  label={{value:`Sample Quantiles (${selCol})`,angle:-90,position:"insideLeft",offset:28,fill:C.muted,fontSize:12}}/>
                <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <Scatter data={qqData} fill={C.accent2} opacity={0.75} name="Q-Q Points"/>
                <ReferenceLine segment={[{x:qqData[0]?.theoretical||(-3),y:mu+((qqData[0]?.theoretical||(-3))*sigma)},{x:qqData[qqData.length-1]?.theoretical||3,y:mu+((qqData[qqData.length-1]?.theoretical||3)*sigma)}]}
                  stroke={C.warn} strokeDasharray="6 3" strokeWidth={2}/>
              </ScatterChart>
            </ResponsiveContainer>
            <div style={{fontSize:11,color:C.muted,textAlign:"center",marginTop:4}}>
              Yellow diagonal = perfect normality reference. S-curves indicate skewness; heavy tails bow outward.
            </div>
          </>
        )}

        {view==="compare"&&(
          <>
            <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
              Distribution Comparison — Normal vs Exponential vs Uniform fit on <span style={{color:C.accent}}>{selCol}</span>
            </div>
            <AxisNote text={`X-axis: ${selCol} value range  |  Y-axis: Probability density  |  Three theoretical distribution fits overlaid`}/>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={multiDist} margin={{top:10,right:30,left:40,bottom:30}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="x" type="number" domain={["auto","auto"]} tick={{fill:C.muted,fontSize:10}}
                  label={{value:`${selCol} values`,position:"insideBottom",offset:-15,fill:C.muted,fontSize:12}}/>
                <YAxis tick={{fill:C.muted,fontSize:10}}
                  label={{value:"Density f(x)",angle:-90,position:"insideLeft",offset:28,fill:C.muted,fontSize:12}}/>
                <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                <Legend wrapperStyle={{fontSize:12,color:C.muted}}/>
                <Line type="monotone" dataKey="normal"      stroke={C.accent}  strokeWidth={2.5} dot={false} name="Normal(μ,σ)"/>
                <Line type="monotone" dataKey="exponential" stroke={C.warn}    strokeWidth={2} dot={false} strokeDasharray="6 3" name="Exponential(1/μ)"/>
                <Line type="monotone" dataKey="uniform"     stroke={C.accent3} strokeWidth={2} dot={false} strokeDasharray="3 3" name="Uniform(min,max)"/>
              </LineChart>
            </ResponsiveContainer>
          </>
        )}
      </Card>

      {/* GoF table */}
      <Card glass>
        <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:14}}>📋 Goodness-of-Fit Summary for <span style={{color:C.accent}}>{selCol}</span></div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {[
            ["Fitted distribution","Normal (Gaussian)"],
            ["Sample size N",arr.length],
            ["Fitted μ",mu.toFixed(5)],
            ["Fitted σ",sigma.toFixed(5)],
            ["Skewness",S.skew(arr).toFixed(4)],
            ["Excess kurtosis",S.kurt(arr).toFixed(4)],
            ["KS statistic D",ks.D],
            ["KS critical (α=0.05)",ks.critical],
            ["KS test result",ks.passes?"✅ Fail to reject H₀ — data may be Normal":"❌ Reject H₀ — departs from Normal at α=0.05"],
            ["SW W-statistic (approx)",sw.W],
            ["SW p-value (approx)",sw.p],
            ["SW result",sw.normal?"✅ Fail to reject normality":"❌ Reject normality (p≤0.05)"],
          ].map(([k,v])=>(
            <div key={k} style={{background:C.surface,borderRadius:8,padding:"9px 13px",
              border:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
              <span style={{color:C.muted,fontSize:12,flexShrink:0}}>{k}</span>
              <span style={{color:typeof v==="string"&&v.startsWith("✅")?C.accent3:typeof v==="string"&&v.startsWith("❌")?C.danger:C.accent3,
                fontWeight:700,fontSize:12,fontFamily:"'JetBrains Mono',monospace",textAlign:"right"}}>{v}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MODULE 5 · STATISTICAL INFERENCE
═══════════════════════════════════════════════════════════ */
function StatInference({dsKey}){
  const ds=DATASETS[dsKey]||DATASETS.sales;
  const numCols=ds.columns.filter(c=>typeof ds.data[0][c]==="number");
  const catCols=ds.columns.filter(c=>typeof ds.data[0][c]==="string"&&c!=="_id"&&c!=="month"&&c!=="student");
  const [tab,setTab]=useState("ci");
  const [col1,setCol1]=useState(numCols[0]||"");
  const [col2,setCol2]=useState(numCols[1]||numCols[0]||"");
  const [catCol,setCatCol]=useState(catCols[0]||"");
  const [conf,setConf]=useState(0.95);

  const arr1=useMemo(()=>ds.data.map(r=>r[col1]).filter(v=>typeof v==="number"),[col1,dsKey]);
  const arr2=useMemo(()=>ds.data.map(r=>r[col2]).filter(v=>typeof v==="number"),[col2,dsKey]);

  const ci1=useMemo(()=>computeCI(arr1,conf),[col1,dsKey,conf]);
  const ci2=useMemo(()=>computeCI(arr2,conf),[col2,dsKey,conf]);
  const tt=useMemo(()=>welchT(arr1,arr2),[col1,col2,dsKey]);
  const sw1=useMemo(()=>shapiroApprox(arr1),[col1,dsKey]);
  const sw2=useMemo(()=>shapiroApprox(arr2),[col2,dsKey]);

  const groupCIs=useMemo(()=>{
    if(!catCol||!col1) return [];
    const groups={};
    ds.data.forEach(r=>{if(!groups[r[catCol]])groups[r[catCol]]=[];if(typeof r[col1]==="number")groups[r[catCol]].push(r[col1]);});
    return Object.entries(groups).map(([g,arr])=>{
      const ci=computeCI(arr,conf);
      return {name:g,mean:+ci.mean.toFixed(3),lower:+ci.lower.toFixed(3),upper:+ci.upper.toFixed(3),
        err:+(ci.upper-ci.mean).toFixed(3),n:ci.n};
    });
  },[catCol,col1,dsKey,conf]);

  /* Z-distribution curve for viz */
  const zCurve=useMemo(()=>{
    const alpha=1-conf, zcrit=Math.abs(normalQ(alpha/2));
    return Array.from({length:80},(_,i)=>{
      const x=-4+i*8/79;
      return {x:+x.toFixed(3),y:+S.normalPDF(x,0,1).toFixed(5),
        reject:(Math.abs(x)>zcrit)?+S.normalPDF(x,0,1).toFixed(5):0,
        accept:(Math.abs(x)<=zcrit)?+S.normalPDF(x,0,1).toFixed(5):0,
        zcrit};
    });
  },[conf]);

  const alpha=1-conf, zcrit=+Math.abs(normalQ(alpha/2)).toFixed(3);

  return (
    <div>
      <SectionTitle icon="🧪" title="Statistical Inference" sub="Confidence intervals, hypothesis testing, and normality tests"/>

      {/* Tabs */}
      <div style={{display:"flex",gap:8,marginBottom:18,flexWrap:"wrap"}}>
        {[["ci","🎯 Confidence Intervals"],["tt","⚖️ t-Test"],["nt","🔔 Normality Tests"],["ztest","🔬 Z-Distribution"]].map(([k,l])=>(
          <Btn key={k} active={tab===k} onClick={()=>setTab(k)}>{l}</Btn>
        ))}
      </div>

      {/* Controls */}
      <Card glass style={{marginBottom:16}}>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{color:C.muted,fontSize:12}}>Col A:</span>
          <Sel value={col1} onChange={setCol1} options={numCols.map(c=>({value:c,label:c}))}/>
          {(tab==="tt")&&<>
            <span style={{color:C.muted,fontSize:12}}>Col B:</span>
            <Sel value={col2} onChange={setCol2} options={numCols.map(c=>({value:c,label:c}))}/>
          </>}
          {tab==="ci"&&catCols.length>0&&<>
            <span style={{color:C.muted,fontSize:12}}>Group by:</span>
            <Sel value={catCol} onChange={setCatCol} options={catCols.map(c=>({value:c,label:c}))}/>
          </>}
          <span style={{color:C.muted,fontSize:12,marginLeft:8}}>Confidence:</span>
          <Sel value={conf} onChange={v=>setConf(+v)}
            options={[{value:0.90,label:"90%"},{value:0.95,label:"95%"},{value:0.99,label:"99%"}]}/>
        </div>
      </Card>

      {/* ── CI TAB ── */}
      {tab==="ci"&&(
        <>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:18}}>
            {[{lbl:col1,ci:ci1,color:C.accent},{lbl:col2,ci:ci2,color:C.accent2}].map(({lbl,ci,color})=>(
              <Card glass key={lbl}>
                <div style={{fontWeight:700,color,fontSize:14,marginBottom:10}}>{lbl}</div>
                {[["Mean",ci.mean.toFixed(5)],["Lower bound",ci.lower.toFixed(5)],
                  ["Upper bound",ci.upper.toFixed(5)],["Std error",ci.se.toFixed(5)],
                  ["z-critical",zcrit],["N",ci.n]].map(([k,v])=>(
                  <div key={k} style={{display:"flex",justifyContent:"space-between",
                    padding:"5px 0",borderBottom:`1px solid ${C.border}22`,fontSize:12}}>
                    <span style={{color:C.muted}}>{k}</span>
                    <span style={{color:C.text,fontFamily:"'JetBrains Mono',monospace",fontWeight:700}}>{v}</span>
                  </div>
                ))}
                <div style={{marginTop:10,padding:"8px 12px",background:color+"18",borderRadius:7,
                  fontWeight:700,fontSize:12,color,textAlign:"center"}}>
                  [{ci.lower.toFixed(3)},  {ci.upper.toFixed(3)}] &nbsp; at {(conf*100).toFixed(0)}% CI
                </div>
                <div style={{marginTop:6,fontSize:11,color:C.muted,textAlign:"center"}}>
                  CI = x̄ ± z·(σ/√n) = {ci.mean.toFixed(3)} ± {zcrit}·({ci.se.toFixed(3)})
                </div>
              </Card>
            ))}
          </div>

          {groupCIs.length>0&&(
            <Card glass>
              <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
                Group-level {(conf*100).toFixed(0)}% CI: <span style={{color:C.accent}}>{col1}</span> by <span style={{color:C.accent2}}>{catCol}</span>
              </div>
              <AxisNote text={`X-axis: ${catCol} categories  |  Y-axis: Mean of ${col1} with ${(conf*100).toFixed(0)}% CI error bars`}/>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={groupCIs} margin={{top:10,right:30,left:30,bottom:40}}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                  <XAxis dataKey="name" tick={{fill:C.muted,fontSize:11}}
                    label={{value:catCol,position:"insideBottom",offset:-25,fill:C.muted,fontSize:12}}/>
                  <YAxis tick={{fill:C.muted,fontSize:10}}
                    label={{value:`Mean of ${col1}`,angle:-90,position:"insideLeft",offset:10,fill:C.muted,fontSize:12}}/>
                  <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                  <ReferenceLine y={ci1.mean} stroke={C.warn} strokeDasharray="5 3"
                    label={{value:"Overall μ",fill:C.warn,fontSize:10}}/>
                  <Bar dataKey="mean" radius={[6,6,0,0]}>
                    <ErrorBar dataKey="err" width={6} strokeWidth={2} stroke={C.text}/>
                    {groupCIs.map((_,i)=><Cell key={i} fill={C.chart[i%C.chart.length]}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}
        </>
      )}

      {/* ── T-TEST TAB ── */}
      {tab==="tt"&&(
        <Card glass>
          <div style={{fontWeight:700,color:C.text,fontSize:15,marginBottom:16}}>
            Welch's Independent t-Test: <span style={{color:C.accent}}>{col1}</span> vs <span style={{color:C.accent2}}>{col2}</span>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10,marginBottom:16}}>
            <StatBox label="t-statistic"   value={tt.t}   color={Math.abs(tt.t)>2?C.danger:C.accent3}/>
            <StatBox label="Degrees of Freedom" value={tt.df} color={C.accent}/>
            <StatBox label="p-value"        value={tt.p}   color={tt.p<0.05?C.danger:C.accent3}/>
            <StatBox label={`Mean ${col1}`} value={tt.m1}  color={C.accent}/>
            <StatBox label={`Mean ${col2}`} value={tt.m2}  color={C.accent2}/>
            <StatBox label={`Std ${col1}`}  value={tt.s1}  color={C.accent}/>
            <StatBox label={`Std ${col2}`}  value={tt.s2}  color={C.accent2}/>
            <StatBox label="Std Error"      value={tt.se}  color={C.warn}/>
          </div>

          <div style={{padding:"14px 18px",borderRadius:10,
            border:`2px solid ${tt.p<0.05?C.danger:C.accent3}`,
            background:tt.p<0.05?C.danger+"14":C.accent3+"12",marginBottom:18}}>
            <div style={{fontWeight:800,color:tt.p<0.05?C.danger:C.accent3,fontSize:14,marginBottom:6}}>
              {tt.p<0.05?"✅  Reject H₀ — Statistically Significant (α=0.05)":"❌  Fail to Reject H₀ — Not Significant (α=0.05)"}
            </div>
            <div style={{color:C.muted,fontSize:12,lineHeight:1.7}}>
              <b style={{color:C.text}}>Hypotheses:</b> H₀: μ₁ = μ₂ &nbsp;|&nbsp; H₁: μ₁ ≠ μ₂ (two-tailed)<br/>
              <b style={{color:C.text}}>Decision:</b> p = {tt.p} {tt.p<0.05?"< 0.05 → reject H₀":"≥ 0.05 → retain H₀"}&nbsp; | &nbsp;
              t({tt.df}) = {tt.t}<br/>
              <b style={{color:C.text}}>Effect direction:</b> {tt.m1>tt.m2?`${col1} has a higher mean (Δ=${(tt.m1-tt.m2).toFixed(3)})`:`${col2} has a higher mean (Δ=${(tt.m2-tt.m1).toFixed(3)})`}
            </div>
          </div>

          <AxisNote text="X-axis: Variables A & B  |  Y-axis: Mean value  |  Error bars = ±1 Std Dev"/>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={[{name:col1,mean:tt.m1,sd:tt.s1},{name:col2,mean:tt.m2,sd:tt.s2}]}
              margin={{top:10,right:30,left:30,bottom:40}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="name" tick={{fill:C.muted,fontSize:12}}
                label={{value:"Variable",position:"insideBottom",offset:-25,fill:C.muted,fontSize:12}}/>
              <YAxis tick={{fill:C.muted,fontSize:10}}
                label={{value:"Mean Value",angle:-90,position:"insideLeft",offset:10,fill:C.muted,fontSize:12}}/>
              <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
              <Bar dataKey="mean" radius={[6,6,0,0]}>
                <ErrorBar dataKey="sd" width={8} strokeWidth={2} stroke={C.text}/>
                <Cell fill={C.accent}/><Cell fill={C.accent2}/>
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* ── NORMALITY TAB ── */}
      {tab==="nt"&&(
        <div>
          {[{lbl:col1,sw:sw1,arr:arr1},{lbl:col2,sw:sw2,arr:arr2}].map(({lbl,sw,arr:d})=>(
            <Card glass key={lbl} style={{marginBottom:16}}>
              <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:12,flexWrap:"wrap"}}>
                <div style={{fontWeight:700,color:C.text,fontSize:14}}>Normality — <span style={{color:C.accent}}>{lbl}</span></div>
                <span style={{padding:"3px 12px",borderRadius:20,fontSize:11,fontWeight:700,
                  background:sw.normal?C.accent3+"22":C.danger+"22",
                  color:sw.normal?C.accent3:C.danger,
                  border:`1px solid ${sw.normal?C.accent3:C.danger}44`}}>
                  {sw.normal?"✅ NORMAL":"❌ NON-NORMAL"}
                </span>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:8,marginBottom:14}}>
                <StatBox label="SW W-stat"   value={sw.W}  color={sw.normal?C.accent3:C.danger}/>
                <StatBox label="p-value"      value={sw.p}  color={sw.p>0.05?C.accent3:C.danger}/>
                <StatBox label="Skewness"     value={S.skew(d).toFixed(3)} color={Math.abs(S.skew(d))>1?C.warn:C.accent3}/>
                <StatBox label="Ex. Kurtosis" value={S.kurt(d).toFixed(3)} color={Math.abs(S.kurt(d))>2?C.warn:C.accent3}/>
                <StatBox label="N"            value={d.length} color={C.muted}/>
              </div>
              <div style={{padding:"10px 16px",borderRadius:8,marginBottom:14,fontSize:12,
                border:`1px solid ${sw.normal?C.accent3:C.danger}44`,
                background:sw.normal?C.accent3+"0d":C.danger+"0d",
                color:sw.normal?C.accent3:C.danger}}>
                <b>Interpretation:</b> {sw.normal
                  ?`W ≈ 1 and p > 0.05 → fail to reject H₀. The distribution of ${lbl} is consistent with normality. Parametric tests are appropriate.`
                  :`p ≤ 0.05 → reject H₀ of normality. ${lbl} departs significantly from a Normal distribution. Consider non-parametric alternatives.`}
              </div>
              <AxisNote text={`X-axis: ${lbl} value bins  |  Y-axis: Frequency count`}/>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={histogram(d,12)} margin={{top:5,right:20,left:20,bottom:20}}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                  <XAxis dataKey="name" tick={{fill:C.muted,fontSize:9}} interval={2}/>
                  <YAxis tick={{fill:C.muted,fontSize:10}} width={32}/>
                  <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
                  <Bar dataKey="count" radius={[4,4,0,0]} name="Count">
                    {histogram(d,12).map((_,i)=><Cell key={i} fill={sw.normal?C.accent3:C.danger} opacity={0.5+i*0.04}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          ))}
        </div>
      )}

      {/* ── Z-DISTRIBUTION TAB ── */}
      {tab==="ztest"&&(
        <Card glass>
          <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:2}}>
            Standard Normal Distribution — Rejection Region Visualization
          </div>
          <AxisNote text={`X-axis: z-score  |  Y-axis: Probability density φ(z)  |  Red = rejection region (α=${(1-conf).toFixed(2)}), Green = acceptance region`}/>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10,marginBottom:16}}>
            <StatBox label="Confidence"    value={`${(conf*100).toFixed(0)}%`} color={C.accent3}/>
            <StatBox label="Significance α" value={(1-conf).toFixed(2)} color={C.danger}/>
            <StatBox label="z-critical (±)" value={zcrit} color={C.warn}/>
            <StatBox label="Reject if |z|>" value={zcrit} color={C.danger}/>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={zCurve} margin={{top:10,right:30,left:40,bottom:30}}>
              <defs>
                <linearGradient id="acceptGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={C.accent3} stopOpacity={0.45}/>
                  <stop offset="95%" stopColor={C.accent3} stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="rejectGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={C.danger} stopOpacity={0.55}/>
                  <stop offset="95%" stopColor={C.danger} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="x" type="number" domain={[-4,4]} tick={{fill:C.muted,fontSize:10}}
                label={{value:"z-score (standard deviations from mean)",position:"insideBottom",offset:-15,fill:C.muted,fontSize:12}}/>
              <YAxis tick={{fill:C.muted,fontSize:10}}
                label={{value:"φ(z) Standard Normal Density",angle:-90,position:"insideLeft",offset:28,fill:C.muted,fontSize:12}}/>
              <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
              <Legend wrapperStyle={{fontSize:12,color:C.muted}}/>
              <ReferenceLine x={zcrit} stroke={C.danger} strokeWidth={2}
                label={{value:`+z*=${zcrit}`,fill:C.danger,fontSize:10,position:"top"}}/>
              <ReferenceLine x={-zcrit} stroke={C.danger} strokeWidth={2}
                label={{value:`-z*=-${zcrit}`,fill:C.danger,fontSize:10,position:"top"}}/>
              <ReferenceLine x={0} stroke={C.muted} strokeDasharray="4 2"/>
              <Area type="monotone" dataKey="accept" stroke={C.accent3} fill="url(#acceptGrad)" strokeWidth={0} name="Acceptance region"/>
              <Area type="monotone" dataKey="reject" stroke={C.danger} fill="url(#rejectGrad)" strokeWidth={0} name="Rejection region"/>
              <Line type="monotone" dataKey="y" stroke={C.accent} strokeWidth={2.5} dot={false} name="φ(z) curve"/>
            </AreaChart>
          </ResponsiveContainer>
          <div style={{background:C.surface,borderRadius:10,padding:"14px 18px",marginTop:14,fontSize:12,lineHeight:1.8}}>
            <div style={{color:C.text,fontWeight:700,marginBottom:6}}>📖 Reading the chart</div>
            <div style={{color:C.muted}}>
              • <span style={{color:C.accent3}}>Green shaded area</span> = acceptance region (|z| ≤ {zcrit}). Fail to reject H₀ if the test statistic falls here.<br/>
              • <span style={{color:C.danger}}>Red shaded areas</span> = rejection region (|z| &gt; {zcrit}). Reject H₀ if the test statistic falls here.<br/>
              • Combined red area = α = {(1-conf).toFixed(2)} ({((1-conf)*100).toFixed(0)}% chance of Type I error).<br/>
              • This is a two-tailed test: α/2 = {((1-conf)/2).toFixed(3)} in each tail.
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   USER GUIDE
═══════════════════════════════════════════════════════════ */
function UserGuide(){
  const modules=[
    {icon:"🔬",title:"1 · Data Exploration",color:C.accent,
      features:["2 built-in datasets: Monthly Sales & Student Records","Upload any CSV file — auto-parses numeric & categorical columns","Export current dataset as CSV","Search / filter rows across all columns","Missing-value bar chart per column","Column dtype chart (numeric vs categorical)","Paginated data preview table with hover highlights"]},
    {icon:"📊",title:"2 · Descriptive Statistics",color:C.accent2,
      features:["Full summary table: N, mean, median, mode, std, variance, min, Q1, Q3, max, IQR, range, skewness, kurtosis, CV%, SEM","Adjustable histogram bins (8–24) with color-gradient bars","Visual box & whisker plot with outlier dots, mean marker","Pearson correlation bar chart vs all other numeric columns","Outlier count via 1.5×IQR rule"]},
    {icon:"🎨",title:"3 · Data Visualization",color:C.accent3,
      features:["Scatter plot with optional category color grouping","Line chart — dual series overlay","Bar chart — raw values or group means","Area chart — dual filled series","Correlation heatmap — full matrix, cyan/red color scale","All charts: labeled X-axis, Y-axis, legend, interactive tooltips"]},
    {icon:"📐",title:"4 · Probability Distributions",color:C.warn,
      features:["PDF — Normal density curve with μ ± σ reference lines","Empirical histogram vs Normal expected count overlay","CDF — theoretical Normal vs empirical ECDF","Normal Q-Q plot with normality reference diagonal","Distribution comparison: Normal vs Exponential vs Uniform","Kolmogorov-Smirnov goodness-of-fit (D-stat, critical value)","Shapiro-Wilk approximation (W-stat, p-value)","Full GoF summary table with pass/fail verdicts"]},
    {icon:"🧪",title:"5 · Statistical Inference",color:C.danger,
      features:["Confidence intervals at 90/95/99% with full formula display","Group-level CI bar chart with error bars","Welch's independent t-test: t, df, p, means, SDs, SE","t-test bar chart with ±1 SD error bars","H₀/H₁ verdict panel with effect-direction statement","Shapiro-Wilk normality test per column with histogram check","Z-distribution rejection region visualizer (two-tailed)","Adjustable α: change confidence level and all charts update live"]},
  ];
  const workflow=[
    "Open Data Exploration → select 📈 Sales → note 48 rows, 5 columns including revenue & region",
    "Descriptive Stats → select revenue → inspect histogram, box plot, and correlations",
    "Visualization → Scatter → X=revenue, Y=units → observe positive correlation",
    "Visualization → Heatmap → confirm revenue↔units r near 0.85",
    "Probability Distributions → revenue → PDF → note normal-ish shape with slight skew",
    "Distributions → CDF view → compare Normal fit to empirical ECDF gap",
    "Distributions → QQ-Plot → check normality of revenue distribution",
    "Statistical Inference → CI tab → col A=revenue, group by region → compare 4 group CIs",
    "Inference → t-Test → revenue vs units → p<0.05, significant mean difference",
    "Inference → Z-Distribution → change confidence to 99% → rejection regions shrink",
  ];
  return (
    <div>
      <SectionTitle icon="📖" title="User Guide" sub="Complete feature reference, module walkthrough, and example analysis workflow"/>
      <div style={{display:"grid",gap:14,marginBottom:24}}>
        {modules.map(m=>(
          <Card glass key={m.title} style={{borderLeft:`3px solid ${m.color}`}}>
            <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:10}}>
              <span style={{fontSize:20}}>{m.icon}</span>
              <span style={{fontWeight:800,color:m.color,fontSize:15,fontFamily:"'Space Grotesk',sans-serif"}}>{m.title}</span>
            </div>
            <ul style={{margin:0,paddingLeft:20,display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:"3px 20px"}}>
              {m.features.map(f=><li key={f} style={{color:C.text,fontSize:12,lineHeight:1.7}}>{f}</li>)}
            </ul>
          </Card>
        ))}
      </div>
      <Card glass style={{borderLeft:`3px solid ${C.accent3}`,marginBottom:16}}>
        <div style={{fontWeight:800,color:C.accent3,fontSize:15,marginBottom:10,fontFamily:"'Space Grotesk',sans-serif"}}>🚀 Example Workflow (Sales Dataset)</div>
        <ol style={{margin:0,paddingLeft:22}}>
          {workflow.map((s,i)=>(
            <li key={i} style={{color:C.text,fontSize:13,marginBottom:6,lineHeight:1.7}}>
              <span style={{color:C.muted,fontSize:11,marginRight:4}}>Step {i+1}.</span>{s}
            </li>
          ))}
        </ol>
      </Card>
      <Card glass>
        <div style={{fontWeight:800,color:C.warn,fontSize:15,marginBottom:10,fontFamily:"'Space Grotesk',sans-serif"}}>📌 Quick Reference — Statistical Formulas</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:8}}>
          {[
            ["Mean","x̄ = Σxᵢ / n"],["Variance","s² = Σ(xᵢ−x̄)² / n"],["Std Dev","s = √s²"],
            ["Skewness","γ₁ = (1/n) Σ[(xᵢ−x̄)/s]³"],["Kurtosis","γ₂ = (1/n) Σ[(xᵢ−x̄)/s]⁴ − 3"],
            ["Pearson r","r = Σ(xᵢ−x̄)(yᵢ−ȳ) / (n·sₓ·sᵧ)"],
            ["CI","x̄ ± z·(s/√n)"],["Welch t","t = (x̄₁−x̄₂) / √(s₁²/n₁ + s₂²/n₂)"],
            ["KS stat D","D = max|F(x) − Fₙ(x)|"],["IQR","Q3 − Q1"],
            ["CV","(s / x̄) × 100"],["SEM","s / √n"],
          ].map(([k,v])=>(
            <div key={k} style={{background:C.surface,borderRadius:8,padding:"8px 12px",
              border:`1px solid ${C.border}`,display:"flex",gap:8,alignItems:"flex-start"}}>
              <span style={{color:C.warn,fontWeight:700,fontSize:12,minWidth:80,flexShrink:0}}>{k}</span>
              <span style={{color:C.text,fontFamily:"'JetBrains Mono',monospace",fontSize:11}}>{v}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   DASHBOARD HOME
═══════════════════════════════════════════════════════════ */
function Dashboard({onNav,dsKey}){
  const ds=DATASETS[dsKey]||DATASETS.sales;
  const numCols=ds.columns.filter(c=>typeof ds.data[0][c]==="number");
  const firstCol=numCols[0]||"";
  const arr=firstCol?ds.data.map(r=>r[firstCol]).filter(v=>typeof v==="number"):[];
  const histData=arr.length?histogram(arr,12):[];
  const curveData=arr.length?Array.from({length:60},(_,i)=>{
    const mn=S.min(arr),mx=S.max(arr),pad=(mx-mn)*0.15;
    const x=mn-pad+i*(mx-mn+2*pad)/59;
    return {x:+x.toFixed(3),y:+S.normalPDF(x,S.mean(arr),S.std(arr)).toFixed(6)};
  }):[];

  const cards=[
    {icon:"🔬",title:"Data Exploration",sub:"Load, preview & profile",id:"explore",color:C.accent},
    {icon:"📊",title:"Descriptive Stats",sub:"Summary measures & box plots",id:"stats",color:C.accent2},
    {icon:"🎨",title:"Visualization",sub:"Charts, scatter & heatmap",id:"viz",color:C.accent3},
    {icon:"📐",title:"Distributions",sub:"PDF, CDF, QQ, GoF",id:"dist",color:C.warn},
    {icon:"🧪",title:"Inference",sub:"CI, t-test, normality",id:"inf",color:C.danger},
    {icon:"📖",title:"User Guide",sub:"Docs & formulas",id:"guide",color:C.pink},
  ];
  /* floating particles */
  const particles=useMemo(()=>Array.from({length:30},(_,i)=>({
    id:i,left:Math.random()*100,top:Math.random()*100,
    size:2+Math.random()*4,delay:Math.random()*5,duration:3+Math.random()*5,
    color:[C.accent,C.accent2,C.accent3,C.pink,C.warn][i%5],
    orbit:Math.random()*360,
  })),[]);

  return (
    <div style={{position:"relative",overflow:"hidden"}}>
      {/* floating particles */}
      {particles.map(p=>(
        <div key={p.id} style={{position:"absolute",left:`${p.left}%`,top:`${p.top}%`,
          width:p.size,height:p.size,borderRadius:"50%",background:p.color,
          opacity:0,pointerEvents:"none",zIndex:0,
          animation:`twinkle ${p.duration}s ease-in-out ${p.delay}s infinite`,
          boxShadow:`0 0 ${p.size*3}px ${p.color}`}}/>
      ))}
      {/* hero */}
      <div style={{position:"relative",zIndex:1,textAlign:"center",padding:"28px 0 24px"}}>
        <div style={{position:"relative",display:"inline-block",marginBottom:8}}>
          <div style={{position:"relative",width:70,height:70,display:"flex",alignItems:"center",justifyContent:"center"}}>
            <LogoMark size={60}/>
            <div style={{position:"absolute",width:80,height:80,borderRadius:"50%",
              border:`2px solid ${C.accent}22`,animation:"orbit 8s linear infinite"}}/>
            <div style={{position:"absolute",width:100,height:100,borderRadius:"50%",
              border:`1px solid ${C.accent2}15`,animation:"orbit 12s linear infinite reverse"}}/>
          </div>
        </div>
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:0}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:0,position:"relative"}}>
            <span style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:46,fontWeight:900,
              background:`linear-gradient(135deg,${C.accent},${C.accent2})`,
              WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",
              textShadow:`0 0 50px ${C.accent}44`,lineHeight:1,paddingRight:0,position:"relative",zIndex:2}}>M</span>
            <span style={{position:"relative",zIndex:1,marginLeft:-4}}>
              <span style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:38,fontWeight:500,fontStyle:"italic",
                color:C.muted,letterSpacing:-1.5,opacity:.35}}>f</span>
            </span>
            <span style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:38,fontWeight:600,
              background:`linear-gradient(90deg,${C.accent2}dd,${C.pink}dd)`,
              WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",
              lineHeight:1,letterSpacing:-1}}>irstl</span>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10,marginTop:4}}>
            <span style={{width:24,height:2,background:`linear-gradient(90deg,transparent,${C.accent3})`,borderRadius:2}}/>
            <span style={{color:C.accent3,fontSize:10,fontWeight:600,letterSpacing:5,textTransform:"uppercase",fontFamily:"'Inter',sans-serif",opacity:.7}}>Data Analysis Toolkit</span>
            <span style={{width:24,height:2,background:`linear-gradient(90deg,${C.accent3},transparent)`,borderRadius:2}}/>
          </div>
        </div>
        <p style={{color:C.muted,fontSize:14,marginTop:8,maxWidth:560,marginLeft:"auto",marginRight:"auto"}}>
          Complete interactive data analysis suite — 5 modules · 2 sample datasets · upload your own CSV
        </p>
        <div style={{display:"flex",gap:8,justifyContent:"center",marginTop:12,flexWrap:"wrap"}}>
          {["Python-grade statistics","In-browser computation","No install required","Labeled axis charts","Export CSV"].map(b=>(
            <span key={b} style={{background:C.card2,border:`1px solid ${C.border}`,borderRadius:20,
              padding:"3px 12px",fontSize:11,color:C.muted}}>{b}</span>
          ))}
        </div>
      </div>

      {/* Live preview mini chart */}
      {arr.length>0&&(
        <Card glass style={{marginBottom:22}}>
          <div style={{fontWeight:700,color:C.text,fontSize:13,marginBottom:2}}>
            📊 Live Preview — {ds.name}: <span style={{color:C.accent}}>{firstCol}</span> distribution
          </div>
          <AxisNote text={`X-axis: ${firstCol} bins  |  Y-axis: Frequency count`}/>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={histData} margin={{top:5,right:20,left:20,bottom:10}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="name" tick={{fill:C.muted,fontSize:9}} interval={3}/>
              <YAxis tick={{fill:C.muted,fontSize:9}} width={28}/>
              <Tooltip content={<TT/>} wrapperStyle={{background:"transparent",border:"none",outline:"none"}} cursor={{stroke:C.border,strokeDasharray:"3 3",fill:"transparent"}}/>
              <Bar dataKey="count" radius={[4,4,0,0]}>
                {histData.map((_,i)=><Cell key={i} fill={`hsl(${190+i*12},72%,55%)`}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Module cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))",gap:12,marginBottom:24}}>
        {cards.map((c,i)=>(
          <div key={c.id} onClick={()=>onNav(c.id)}
            className="glow-hover glass-card"
            style={{animation:`fade-up .45s ease-out ${0.08*i}s both`,
              border:`1px solid ${c.color}44`,borderRadius:14,padding:"20px 18px",
              cursor:"pointer",background:"rgba(17,24,39,0.6)",backdropFilter:"blur(12px)",
              position:"relative",overflow:"hidden"}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=c.color+"aa";e.currentTarget.style.background=c.color+"15";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=c.color+"44";e.currentTarget.style.background="rgba(17,24,39,0.6)";}}>
            <div style={{position:"absolute",top:"-30%",right:"-30%",width:80,height:80,borderRadius:"50%",
              background:`radial-gradient(circle,${c.color}15,transparent)`,pointerEvents:"none"}}/>
            <div style={{fontSize:32,marginBottom:10,animation:"float 5s ease-in-out infinite",animationDelay:`${i*0.3}s`}}>{c.icon}</div>
            <div style={{fontWeight:800,color:c.color,fontSize:14,fontFamily:"'Space Grotesk',sans-serif"}}>{c.title}</div>
            <div style={{color:C.muted,fontSize:12,marginTop:4}}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Dataset quick stats */}
      <Card glass>
        <div style={{fontWeight:700,color:C.text,fontSize:14,marginBottom:12}}>📦 Sample Datasets</div>
        <div style={{display:"grid",gap:8}}>
          {Object.entries(DATASETS).map(([k,v])=>(
            <div key={k} style={{background:C.surface,borderRadius:8,padding:"10px 14px",
              border:`1px solid ${C.border}`,display:"flex",gap:12,alignItems:"center"}}>
              <span style={{fontSize:18}}>{v.name.split(" ")[0]}</span>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,color:C.text,fontSize:13}}>{v.name.replace(/^.\s/,"")}</div>
                <div style={{color:C.muted,fontSize:11,marginTop:2}}>{v.description}</div>
              </div>
              <div style={{display:"flex",gap:8,flexShrink:0}}>
                <span style={{background:C.accent+"1a",color:C.accent,borderRadius:6,padding:"2px 8px",fontSize:11,fontWeight:700}}>{v.data.length} rows</span>
                <span style={{background:C.accent2+"1a",color:C.accent2,borderRadius:6,padding:"2px 8px",fontSize:11,fontWeight:700}}>{v.columns.length} cols</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   APP ROOT
═══════════════════════════════════════════════════════════ */
const TABS=[
  {id:"home",  icon:"🏠",label:"Home"},
  {id:"explore",icon:"🔬",label:"Exploration"},
  {id:"stats", icon:"📊",label:"Descriptive Stats"},
  {id:"viz",   icon:"🎨",label:"Visualization"},
  {id:"dist",  icon:"📐",label:"Distributions"},
  {id:"inf",   icon:"🧪",label:"Inference"},
  {id:"guide", icon:"📖",label:"Guide"},
];

export default function App(){
  const [tab,setTab]=useState("home");
  const [dsKey,setDsKey]=useState("sales");
  const [dataRev,setDataRev]=useState(0);
  const bumpRev=()=>setDataRev(r=>r+1);

  return (
    <div style={{minHeight:"100vh",
      background:`radial-gradient(ellipse at 20% 0%, ${C.accent}08 0%, transparent 50%),
                  radial-gradient(ellipse at 80% 100%, ${C.accent2}06 0%, transparent 50%),
                  radial-gradient(ellipse at 50% 50%, ${C.accent3}04 0%, transparent 50%),
                  ${C.bg}`,
      fontFamily:"'Inter',sans-serif",color:C.text}}>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:5px;height:5px;}
        ::-webkit-scrollbar-track{background:#07090f;}
        ::-webkit-scrollbar-thumb{background:#1e2d45;border-radius:3px;}
        select option{background:#111827;}
        button:hover{opacity:.9;}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-20px)}}
        @keyframes pulse-glow{0%,100%{opacity:.15;transform:scale(1)}50%{opacity:.3;transform:scale(1.05)}}
        @keyframes fade-up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
        @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
        @keyframes orbit{from{transform:rotate(0deg) translateX(60px) rotate(0deg)}to{transform:rotate(360deg) translateX(60px) rotate(-360deg)}}
        @keyframes twinkle{0%,100%{opacity:.2}50%{opacity:.8}}
        @keyframes gradient-shift{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
        .page-enter{animation:fade-up .45s ease-out both}
        .glass-card{background:rgba(17,24,39,0.7)!important;backdrop-filter:blur(16px)!important;-webkit-backdrop-filter:blur(16px)!important;}
        .glow-hover{transition:all .3s cubic-bezier(.4,0,.2,1)!important;}
        .glow-hover:hover{box-shadow:0 0 30px rgba(34,211,238,0.15),0 0 60px rgba(34,211,238,0.05)!important;transform:translateY(-2px)!important;}
      `}</style>

      {/* ─ Header ─ */}
      <div style={{background:`rgba(7,9,15,0.8)`,backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",
        borderBottom:`1px solid ${C.border}`,position:"sticky",top:0,zIndex:50}}>
        <div style={{maxWidth:1260,margin:"0 auto",padding:"0 20px"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 0 0"}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",
                animation:"float 3s ease-in-out infinite",
                filter:`drop-shadow(0 0 10px ${C.accent}33)`}}>
                <LogoMark size={34}/>
              </div>
              <div>
                <div style={{display:"flex",alignItems:"center",gap:0}}>
                  <span style={{fontFamily:"'Space Grotesk',sans-serif",fontWeight:900,fontSize:22,
                    background:`linear-gradient(135deg,${C.accent},${C.accent2})`,
                    WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",
                    lineHeight:1,position:"relative",zIndex:2}}>M</span>
                  <span style={{position:"relative",zIndex:1,marginLeft:-2}}>
                    <span style={{fontFamily:"'Space Grotesk',sans-serif",fontSize:18,fontWeight:400,fontStyle:"italic",
                      color:C.muted,letterSpacing:-1,opacity:.3}}>f</span>
                  </span>
                  <span style={{fontFamily:"'Space Grotesk',sans-serif",fontWeight:600,fontSize:18,
                    background:`linear-gradient(90deg,${C.accent2}dd,${C.pink}dd)`,
                    WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",
                    lineHeight:1,letterSpacing:-.5}}>irstl</span>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:3,marginTop:1}}>
                  <span style={{width:10,height:1,background:`linear-gradient(90deg,transparent,${C.accent3})`,borderRadius:1}}/>
                  <span style={{color:C.accent3,fontSize:8,fontWeight:600,letterSpacing:2,textTransform:"uppercase",opacity:.7}}>Toolkit</span>
                  <span style={{width:10,height:1,background:`linear-gradient(90deg,${C.accent3},transparent)`,borderRadius:1}}/>
                </div>
              </div>
            </div>
            <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
              <span style={{background:C.accent+"18",color:C.accent,border:`1px solid ${C.accent}33`,
                borderRadius:20,padding:"2px 10px",fontSize:10,fontWeight:700}}>v3.0</span>
              <div style={{display:"flex",gap:3,alignItems:"center"}}>
                {Object.entries(DATASETS).map(([k,v])=>(
                  <button key={k} onClick={()=>{setDsKey(k);}}
                    style={{background:dsKey===k?C.accent3+"22":"transparent",
                      color:dsKey===k?C.accent3:C.muted,
                      border:`1px solid ${dsKey===k?C.accent3+"66":C.border}`,
                      borderRadius:12,padding:"2px 8px",fontSize:9,fontWeight:700,
                      cursor:"pointer",transition:"all .2s",whiteSpace:"nowrap",
                      boxShadow:dsKey===k?`0 0 10px ${C.accent3}22`:"none"}}>
                    {v.name.replace(/^. /,"")}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {/* Tab nav */}
          <div style={{display:"flex",gap:0,overflowX:"auto",paddingBottom:"1px",marginTop:4}}>
            {TABS.map(t=>(
              <button key={t.id} onClick={()=>setTab(t.id)}
                style={{padding:"10px 16px",background:"transparent",border:"none",cursor:"pointer",
                  color:tab===t.id?C.accent:C.muted,
                  borderBottom:tab===t.id?`2px solid ${C.accent}`:"2px solid transparent",
                  fontWeight:tab===t.id?700:400,fontSize:12,whiteSpace:"nowrap",
                  transition:"color .15s, border-color .15s",fontFamily:"'Inter',sans-serif",
                  textShadow:tab===t.id?`0 0 20px ${C.accent}44`:"none",
                  position:"relative"}}>
                {t.icon} {t.label}
                {tab===t.id&&<div style={{position:"absolute",bottom:-1,left:"20%",width:"60%",height:2,
                  background:`linear-gradient(90deg,transparent,${C.accent},transparent)`,
                  borderRadius:"50%",opacity:.6}}/>}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ─ Content ─ */}
      <div style={{maxWidth:1260,margin:"0 auto",padding:"26px 20px 50px"}}>
        {tab==="home"    && <PageAnim id={"home"+dsKey+dataRev}><Dashboard onNav={setTab} dsKey={dsKey}/></PageAnim>}
        {tab==="explore" && <PageAnim id={"explore"+dsKey+dataRev}><DataExploration dsKey={dsKey} onDsChange={k=>{setDsKey(k);}} bumpRev={bumpRev}/></PageAnim>}
        {tab==="stats"   && <PageAnim id={"stats"+dsKey+dataRev}><DescriptiveStats dsKey={dsKey}/></PageAnim>}
        {tab==="viz"     && <PageAnim id={"viz"+dsKey+dataRev}><DataViz dsKey={dsKey}/></PageAnim>}
        {tab==="dist"    && <PageAnim id={"dist"+dsKey+dataRev}><ProbabilityDists dsKey={dsKey}/></PageAnim>}
        {tab==="inf"     && <PageAnim id={"inf"+dsKey+dataRev}><StatInference dsKey={dsKey}/></PageAnim>}
        {tab==="guide"   && <PageAnim id={"guide"+dsKey+dataRev}><UserGuide/></PageAnim>}
      </div>

      {/* ─ Footer ─ */}
      <div style={{borderTop:`1px solid ${C.border}44`,textAlign:"center",
        padding:"16px 20px",color:C.muted,fontSize:11,
        background:`linear-gradient(0deg,${C.accent}06,transparent)`,
        backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)"}}>
        <span style={{fontFamily:"'Space Grotesk',sans-serif",fontWeight:800,fontSize:13,
          background:`linear-gradient(135deg,${C.accent},${C.accent2})`,
          WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>M</span>
        <span style={{fontFamily:"'Space Grotesk',sans-serif",fontWeight:500,fontSize:12,
          color:C.muted}}>firstl</span>
        <span style={{color:C.muted,fontSize:10}}> v3.0 · 5 analysis modules · 2 sample datasets · CSV upload &amp; export · All computations run locally in your browser</span>
      </div>
    </div>
  );
}
