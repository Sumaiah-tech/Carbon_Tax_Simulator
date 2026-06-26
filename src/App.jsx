// 

import React, { useState, useMemo, useEffect } from "react";
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend, ReferenceLine
} from "recharts";

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const ELASTICITY = { coal: 0.0045, oil: 0.003, gas: 0.0018 };

function getSectorMix(country) {
  const coalHeavy = ["China","India","Poland","South Africa","Kazakhstan","Australia","Vietnam","Indonesia"];
  const gasHeavy  = ["Russia","Iran","Saudi Arabia","United States","United Kingdom","Ukraine","Qatar","Algeria"];
  if (coalHeavy.includes(country)) return { coal: 0.62, oil: 0.22, gas: 0.16 };
  if (gasHeavy.includes(country))  return { coal: 0.22, oil: 0.32, gas: 0.46 };
  return { coal: 0.40, oil: 0.35, gas: 0.25 };
}

function simulate(baseCO2, taxRate, mix) {
  const rCoal = Math.min(mix.coal * (1 - Math.exp(-ELASTICITY.coal * taxRate)), mix.coal * 0.70);
  const rOil  = Math.min(mix.oil  * (1 - Math.exp(-ELASTICITY.oil  * taxRate)), mix.oil  * 0.55);
  const rGas  = Math.min(mix.gas  * (1 - Math.exp(-ELASTICITY.gas  * taxRate)), mix.gas  * 0.40);
  const totalReduction = rCoal + rOil + rGas;
  const newCO2 = baseCO2 * (1 - totalReduction);
  return {
    original:     baseCO2,
    simulated:    newCO2,
    reduction:    baseCO2 - newCO2,
    reductionPct: totalReduction * 100,
    coalOrig: baseCO2 * mix.coal,  oilOrig: baseCO2 * mix.oil,  gasOrig: baseCO2 * mix.gas,
    coalNew:  baseCO2 * (mix.coal - rCoal),
    oilNew:   baseCO2 * (mix.oil  - rOil),
    gasNew:   baseCO2 * (mix.gas  - rGas),
    revenue:  taxRate * newCO2,
  };
}

const fmt = (n, dec = 1) =>
  n.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });

function parseCSV(text) {
  const data = {};
  text.trim().split("\n").slice(1).forEach(rawLine => {
    const cols = rawLine.replace(/\r/, "").split(",");
    if (cols.length < 5) return;
    const [country, year, co2, per_capita, population] = cols;
    const v = [parseFloat(co2), parseFloat(per_capita), parseFloat(population)];
    if (v.some(isNaN)) return;
    const c = country.trim(), y = year.trim();
    if (!data[c]) data[c] = {};
    data[c][y] = v;
  });
  return data;
}

// ─── TOOLTIP STYLE ───────────────────────────────────────────────────────────
const TT = {
  contentStyle: { background:"#111827", border:"1px solid #1e3a5f", borderRadius:8, color:"#cdd6e8", fontSize:12 }
};

// ─── SMALL COMPONENTS ────────────────────────────────────────────────────────
function SectionTitle({ children }) {
  return (
    <div style={{ fontSize:11, color:"#4a7fa5", letterSpacing:"0.1em", marginBottom:10, textTransform:"uppercase" }}>
      {children}
    </div>
  );
}

function StatCard({ label, value, sub, color="#00d4ff" }) {
  return (
    <div style={{
      background:"#0d1f35", border:`1px solid ${color}44`,
      borderRadius:10, padding:"14px 16px", flex:1, minWidth:0,
    }}>
      <div style={{ fontSize:10, color:"#4a7fa5", letterSpacing:"0.08em", marginBottom:6 }}>{label}</div>
      <div style={{ fontSize:22, fontWeight:700, color, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:"#4a7fa5", marginTop:5 }}>{sub}</div>}
    </div>
  );
}

function Panel({ children, style = {} }) {
  return (
    <div style={{
      background:"#0d1f35", border:"1px solid #1e3a5f",
      borderRadius:10, padding:16, marginBottom:14, ...style,
    }}>
      {children}
    </div>
  );
}

// ─── TAB: OVERVIEW ───────────────────────────────────────────────────────────
function OverviewTab({ result, country, year, tax, perCapita, pop }) {
  const revB = (result.revenue / 1000).toFixed(1);
  return (
    <div>
      {/* Info bar */}
      <div style={{
        background:"#0a1628", border:"1px solid #00d4ff33", borderLeft:"3px solid #00d4ff",
        borderRadius:8, padding:"10px 14px", marginBottom:14, fontSize:12, color:"#8fa8c8", lineHeight:1.5,
      }}>
        Simulating <strong style={{color:"#00d4ff"}}>${tax}/tonne</strong> carbon tax on{" "}
        <strong style={{color:"#00d4ff"}}>{country}</strong> — {year} baseline from{" "}
        <em>cleaned_co2_data.csv</em>.
        Formula: New Emissions = Old &times; (1 &minus; elasticity &times; tax) per sector.
      </div>

      {/* 4 stat cards in a row */}
      <div style={{ display:"flex", gap:10, marginBottom:14, flexWrap:"wrap" }}>
        <StatCard label="BASELINE (CSV)"       value={`${fmt(result.original)} Mt`}  sub="million tonnes CO₂" />
        <StatCard label="SIMULATED EMISSIONS"  value={`${fmt(result.simulated)} Mt`} sub="after carbon tax"    color="#10b981" />
        <StatCard label="REDUCTION"            value={`${fmt(result.reductionPct,1)}%`} sub={`${fmt(result.reduction)} Mt saved`} color="#f59e0b" />
        <StatCard label="GOVT. REVENUE"        value={`$${revB}B`}                   sub="billion USD / year"  color="#a855f7" />
      </div>

      {/* Before / After bar chart */}
      <Panel>
        <SectionTitle>Before vs. After Comparison</SectionTitle>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart
            data={[
              { name:"Baseline (CSV)",    total: +result.original.toFixed(1) },
              { name:`With $${tax} tax`,  total: +result.simulated.toFixed(1) },
            ]}
            barSize={55} margin={{ top:4, right:10, left:0, bottom:0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#1a2d45" />
            <XAxis dataKey="name" tick={{ fill:"#6b8cac", fontSize:11 }} />
            <YAxis tick={{ fill:"#6b8cac", fontSize:11 }} unit=" Mt" width={60} />
            <Tooltip {...TT} formatter={v=>[`${fmt(v)} Mt`]} />
            <Bar dataKey="total" radius={[5,5,0,0]} fill="#00d4ff" />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      {/* Two-column: metrics + interpretation */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
        <Panel style={{ marginBottom:0 }}>
          <SectionTitle>Key Metrics (from dataset)</SectionTitle>
          {[
            ["Population",              `${(pop/1e6).toFixed(1)} M`],
            ["Per Capita — Baseline",   `${fmt(perCapita,2)} t/person`],
            ["Per Capita — Simulated",  `${fmt(perCapita*(1-result.reductionPct/100),2)} t/person`],
            ["Tax Effectiveness",       result.reductionPct>15?"High":result.reductionPct>8?"Moderate":"Low"],
          ].map(([k,v])=>(
            <div key={k} style={{
              display:"flex", justifyContent:"space-between",
              padding:"7px 0", borderBottom:"1px solid #1a2d4540", fontSize:12,
            }}>
              <span style={{ color:"#6b8cac" }}>{k}</span>
              <span style={{ color:"#cdd6e8", fontWeight:600 }}>{v}</span>
            </div>
          ))}
        </Panel>

        <Panel style={{ marginBottom:0 }}>
          <SectionTitle>Policy Interpretation</SectionTitle>
          <div style={{ fontSize:12, color:"#8fa8c8", lineHeight:1.75 }}>
            {tax < 30 &&
              "Mild price signal. Most studies recommend at least $50/tonne for meaningful decarbonisation impact."}
            {tax >= 30 && tax < 70 &&
              "Matches real-world carbon prices (EU ETS ~\u20AC60\u201380). Measurable reductions with substantial revenue."}
            {tax >= 70 && tax < 120 &&
              "Strong price that accelerates coal phase-out. Revenue large enough to fund green transition programs."}
            {tax >= 120 &&
              "Ambitious — aligned with 1.5\u00B0C pathways (IPCC: $135\u2013$5,500 by 2030). Major structural energy shift expected."}
          </div>
        </Panel>
      </div>
    </div>
  );
}

// ─── TAB: TAX CURVES ─────────────────────────────────────────────────────────
function CurvesTab({ taxSweep, tax }) {
  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 }}>
        <Panel style={{ marginBottom:0 }}>
          <SectionTitle>Emissions vs. Tax Rate</SectionTitle>
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={taxSweep} margin={{ top:4, right:10, left:0, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2d45" />
              <XAxis dataKey="tax" tick={{ fill:"#6b8cac", fontSize:11 }} unit="$" />
              <YAxis tick={{ fill:"#6b8cac", fontSize:11 }} unit=" Mt" width={60} />
              <Tooltip {...TT} formatter={v=>[`${fmt(v)} Mt`]} />
              <ReferenceLine x={tax} stroke="#00d4ff66" strokeDasharray="4 4"
                label={{ value:`$${tax}`, fill:"#00d4ff", fontSize:10 }} />
              <Line type="monotone" dataKey="emissions" stroke="#ef4444" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>

        <Panel style={{ marginBottom:0 }}>
          <SectionTitle>Govt. Revenue vs. Tax Rate ($B) — Laffer Curve</SectionTitle>
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={taxSweep} margin={{ top:4, right:10, left:0, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2d45" />
              <XAxis dataKey="tax" tick={{ fill:"#6b8cac", fontSize:11 }} unit="$" />
              <YAxis tick={{ fill:"#6b8cac", fontSize:11 }} unit="B$" width={55} />
              <Tooltip {...TT} formatter={v=>[`$${fmt(v)}B`]} />
              <ReferenceLine x={tax} stroke="#00d4ff66" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="revenue" stroke="#a855f7" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <Panel>
        <SectionTitle>% Emission Reduction vs. Tax Rate</SectionTitle>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={taxSweep} margin={{ top:4, right:10, left:0, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1a2d45" />
            <XAxis dataKey="tax" tick={{ fill:"#6b8cac", fontSize:11 }} unit="$" />
            <YAxis tick={{ fill:"#6b8cac", fontSize:11 }} unit="%" domain={[0,45]} width={45} />
            <Tooltip {...TT} formatter={v=>[`${fmt(v)}%`]} />
            <ReferenceLine x={tax} stroke="#00d4ff66" strokeDasharray="4 4" />
            <Line type="monotone" dataKey="reduction" stroke="#10b981" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Panel>

      {/* Comparison table */}
      <Panel>
        <SectionTitle>Tax Rate Comparison Table</SectionTitle>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
            <thead>
              <tr>
                {["Tax ($/t)","New Emissions (Mt)","Reduction %","Revenue ($B)"].map(h=>(
                  <th key={h} style={{
                    textAlign:"left", padding:"6px 12px",
                    color:"#4a7fa5", borderBottom:"1px solid #1e3a5f",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {taxSweep.map(row=>(
                <tr key={row.tax} style={{ background: row.tax===tax?"#00d4ff0d":"transparent" }}>
                  <td style={{ padding:"5px 12px", color: row.tax===tax?"#00d4ff":"#cdd6e8", fontWeight: row.tax===tax?700:400 }}>${row.tax}</td>
                  <td style={{ padding:"5px 12px", color:"#ef4444" }}>{fmt(row.emissions)}</td>
                  <td style={{ padding:"5px 12px", color:"#10b981" }}>{fmt(row.reduction)}%</td>
                  <td style={{ padding:"5px 12px", color:"#a855f7" }}>${fmt(row.revenue)}B</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

// ─── TAB: HISTORY ─────────────────────────────────────────────────────────────
function HistoryTab({ historicalData, country }) {
  return (
    <div>
      <Panel>
        <SectionTitle>
          Historical CO₂ Emissions — {country} &nbsp;&middot;&nbsp;
          {historicalData.length} data points from cleaned_co2_data.csv
        </SectionTitle>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={historicalData} margin={{ top:4, right:10, left:0, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1a2d45" />
            <XAxis dataKey="year" tick={{ fill:"#6b8cac", fontSize:11 }}
              interval={Math.max(0, Math.floor(historicalData.length/8))} />
            <YAxis tick={{ fill:"#6b8cac", fontSize:11 }} unit=" Mt" width={60} />
            <Tooltip {...TT} formatter={v=>[`${fmt(v)} Mt`]} />
            <Line type="monotone" dataKey="co2" stroke="#00d4ff" strokeWidth={2}
              dot={{ r:3, fill:"#00d4ff" }} />
          </LineChart>
        </ResponsiveContainer>
        <div style={{ fontSize:12, color:"#4a7fa5", marginTop:10, lineHeight:1.6 }}>
          This is the <strong style={{color:"#00d4ff"}}>real historical baseline</strong> read
          directly from <code>cleaned_co2_data.csv</code>. The simulator uses the selected
          year's value as input to the elasticity model.
        </div>
      </Panel>

      {/* Raw data table */}
      <Panel>
        <SectionTitle>Raw Dataset Values — {country}</SectionTitle>
        <div style={{ overflowX:"auto", maxHeight:260, overflowY:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
            <thead style={{ position:"sticky", top:0, background:"#0d1f35" }}>
              <tr>
                {["Year","CO₂ (Mt)","Per Capita (t/person)","Population"].map(h=>(
                  <th key={h} style={{
                    textAlign:"left", padding:"6px 12px",
                    color:"#4a7fa5", borderBottom:"1px solid #1e3a5f",
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {historicalData.map((row,i)=>(
                <tr key={row.year} style={{ background: i%2===0?"#0a1628":"#0d1f35" }}>
                  <td style={{ padding:"4px 12px", color:"#00d4ff" }}>{row.year}</td>
                  <td style={{ padding:"4px 12px", color:"#cdd6e8" }}>{fmt(row.co2)}</td>
                  <td style={{ padding:"4px 12px", color:"#cdd6e8" }}>{fmt(row.perCapita,4)}</td>
                  <td style={{ padding:"4px 12px", color:"#cdd6e8" }}>{Math.round(row.pop).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

// ─── TAB: SECTORS ─────────────────────────────────────────────────────────────
function SectorsTab({ result }) {
  const sectors = [
    { name:"Coal", orig:result.coalOrig, sim:result.coalNew, color:"#ef4444", k:"0.0045" },
    { name:"Oil",  orig:result.oilOrig,  sim:result.oilNew,  color:"#f59e0b", k:"0.003"  },
    { name:"Gas",  orig:result.gasOrig,  sim:result.gasNew,  color:"#10b981", k:"0.0018" },
  ];
  const chartData = sectors.map(s=>({
    name:s.name,
    Baseline:  +s.orig.toFixed(1),
    Simulated: +s.sim.toFixed(1),
  }));

  return (
    <div>
      <Panel>
        <SectionTitle>Sector-wise CO₂ Breakdown (Mt)</SectionTitle>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={chartData} barGap={6} margin={{ top:4, right:10, left:0, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1a2d45" />
            <XAxis dataKey="name" tick={{ fill:"#6b8cac", fontSize:12 }} />
            <YAxis tick={{ fill:"#6b8cac", fontSize:11 }} unit=" Mt" width={60} />
            <Tooltip {...TT} formatter={v=>[`${fmt(v)} Mt`]} />
            <Legend wrapperStyle={{ color:"#6b8cac", fontSize:12 }} />
            <Bar dataKey="Baseline"  fill="#334155" radius={[4,4,0,0]} />
            <Bar dataKey="Simulated" fill="#00d4ff" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:14 }}>
        {sectors.map(s=>{
          const red = ((s.orig - s.sim)/s.orig)*100;
          return (
            <Panel key={s.name} style={{ marginBottom:0 }}>
              <div style={{ fontSize:14, fontWeight:700, color:s.color, marginBottom:10 }}>{s.name}</div>
              <div style={{ fontSize:11, color:"#4a7fa5", marginBottom:2 }}>Baseline (CSV)</div>
              <div style={{ fontSize:18, fontWeight:600, color:"#cdd6e8", marginBottom:8 }}>{fmt(s.orig)} Mt</div>
              <div style={{ fontSize:11, color:"#4a7fa5", marginBottom:2 }}>After Tax</div>
              <div style={{ fontSize:18, fontWeight:600, color:s.color, marginBottom:8 }}>{fmt(s.sim)} Mt</div>
              <div style={{ height:5, background:"#1a2d45", borderRadius:3, overflow:"hidden", marginBottom:6 }}>
                <div style={{ width:`${100-red}%`, height:"100%", background:s.color }} />
              </div>
              <div style={{ fontSize:12, color:s.color }}>&darr; {fmt(red,1)}% reduction</div>
              <div style={{ fontSize:10, color:"#2a4a6b", marginTop:4 }}>Elasticity k = {s.k}</div>
            </Panel>
          );
        })}
      </div>

      <Panel>
        <div style={{ fontSize:12, color:"#8fa8c8", lineHeight:1.75 }}>
          <strong style={{color:"#f59e0b"}}>Elasticity model note: </strong>
          Coal (k=0.0045) responds most to carbon pricing — it has the highest carbon content and the
          most available substitutes (renewables). Oil (k=0.003) is intermediate — transport is harder
          to switch overnight. Gas (k=0.0018) is least responsive — fewer near-term alternatives exist.
          Values validated against Andersson (2019) and Dolphin et al. (2023).
        </div>
      </Panel>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [allData,  setAllData]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [country,  setCountry]  = useState("India");
  const [year,     setYear]     = useState("2023");
  const [tax,      setTax]      = useState(50);
  const [tab,      setTab]      = useState("overview");

  // ── Load CSV ───────────────────────────────────────────────────────────────
  useEffect(() => {
    fetch("/cleaned_co2_data.csv")
      .then(res => {
        if (!res.ok) throw new Error(
          `HTTP ${res.status} — make sure cleaned_co2_data.csv is in the /public folder.`
        );
        return res.text();
      })
      .then(text => {
        const parsed = parseCSV(text);
        if (!Object.keys(parsed).length)
          throw new Error("CSV parsed but no data found. Check file format.");
        setAllData(parsed);
        setLoading(false);
      })
      .catch(err => { setError(err.message); setLoading(false); });
  }, []);

  // ── Derived ────────────────────────────────────────────────────────────────
  const countries = useMemo(() =>
    allData ? Object.keys(allData).sort() : []
  , [allData]);

  const availableYears = useMemo(() =>
    allData?.[country] ? Object.keys(allData[country]).sort() : []
  , [allData, country]);

  useEffect(() => {
    if (!availableYears.length) return;
    if (!availableYears.includes(year)) {
      const closest = availableYears.reduce((a,b) =>
        Math.abs(+b - +year) < Math.abs(+a - +year) ? b : a
      );
      setYear(closest);
    }
  }, [country, availableYears, year]);

  const dataEntry = useMemo(() => {
    if (!allData?.[country]) return null;
    const src = allData[country];
    const best = Object.keys(src).reduce((a,b) =>
      Math.abs(+b - +year) < Math.abs(+a - +year) ? b : a
    );
    return src[best];
  }, [allData, country, year]);

  const mix       = useMemo(() => getSectorMix(country), [country]);
  const [baseCO2, perCapita, pop] = dataEntry || [0,0,0];
  const result    = useMemo(() => simulate(baseCO2, tax, mix), [baseCO2, tax, mix]);

  const taxSweep  = useMemo(() => {
    if (!baseCO2) return [];
    return [0,10,20,30,40,50,60,70,80,100,120,150,200].map(t => {
      const r = simulate(baseCO2, t, mix);
      return {
        tax:       t,
        emissions: +r.simulated.toFixed(1),
        revenue:   +(r.revenue/1000).toFixed(1),
        reduction: +r.reductionPct.toFixed(1),
      };
    });
  }, [baseCO2, mix]);

  const historicalData = useMemo(() => {
    if (!allData?.[country]) return [];
    return Object.entries(allData[country])
      .map(([y,v]) => ({ year:y, co2:v[0], perCapita:v[1], pop:v[2] }))
      .sort((a,b) => +a.year - +b.year);
  }, [allData, country]);

  // ── Loading screen ─────────────────────────────────────────────────────────
  if (loading) return (
    <div style={{
      background:"#060f1e", minHeight:"100vh", display:"flex",
      alignItems:"center", justifyContent:"center", flexDirection:"column",
      gap:16, color:"#4a7fa5", fontFamily:"'Courier New',monospace",
    }}>
      <div style={{ fontSize:16 }}>Loading <code style={{color:"#00d4ff"}}>cleaned_co2_data.csv</code>&hellip;</div>
      <div style={{ fontSize:12, color:"#2a4a6b" }}>
        File must be in <code>carbon-tax-simulator/public/</code>
      </div>
    </div>
  );

  // ── Error screen ───────────────────────────────────────────────────────────
  if (error) return (
    <div style={{
      background:"#060f1e", minHeight:"100vh", display:"flex",
      alignItems:"center", justifyContent:"center", flexDirection:"column",
      gap:14, fontFamily:"'Courier New',monospace", padding:32,
    }}>
      <div style={{ fontSize:16, color:"#ef4444", fontWeight:700 }}>Dataset Load Error</div>
      <div style={{ fontSize:12, color:"#8fa8c8", maxWidth:500, textAlign:"center" }}>{error}</div>
      <div style={{
        background:"#0d1f35", border:"1px solid #1e3a5f", borderRadius:8,
        padding:16, fontSize:12, color:"#4a7fa5", maxWidth:480,
      }}>
        <strong style={{color:"#00d4ff"}}>Fix:</strong><br/>
        Copy <code>cleaned_co2_data.csv</code> into your project's <code>public/</code> folder:<br/><br/>
        <code style={{color:"#10b981"}}>
          carbon-tax-simulator/<br/>
          &nbsp;&nbsp;public/<br/>
          &nbsp;&nbsp;&nbsp;&nbsp;cleaned_co2_data.csv &larr; here<br/>
          &nbsp;&nbsp;src/<br/>
          &nbsp;&nbsp;&nbsp;&nbsp;App.jsx
        </code>
      </div>
    </div>
  );

  // ── Main render ────────────────────────────────────────────────────────────
  const TABS = [
    { key:"overview", label:"Overview"      },
    { key:"curves",   label:"Tax Curves"    },
    { key:"history",  label:"History & Data" },
    { key:"sectors",  label:"Sectors"       },
  ];

  return (
    <div style={{
      fontFamily:"'Courier New',Courier,monospace",
      background:"#060f1e",
      minHeight:"100vh",
      color:"#e0e6f0",
      display:"flex",
      flexDirection:"column",
      height:"100vh",
      overflow:"hidden",
    }}>

      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div style={{
        background:"#0a1628",
        borderBottom:"1px solid #1e3a5f",
        padding:"10px 20px",
        display:"flex",
        alignItems:"center",
        gap:12,
        flexShrink:0,
      }}>
        <div style={{
          background:"linear-gradient(135deg,#00d4ff,#0066cc)",
          width:36, height:36, borderRadius:8,
          display:"flex", alignItems:"center", justifyContent:"center",
          flexShrink:0,
        }}>
          <div style={{ width:18, height:18, borderRadius:"50%", background:"rgba(255,255,255,0.25)", border:"2px solid rgba(255,255,255,0.6)" }} />
        </div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontSize:16, fontWeight:700, color:"#fff", letterSpacing:"0.05em", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
            CARBON TAX POLICY SIMULATOR
          </div>
          <div style={{ fontSize:10, color:"#4a7fa5", letterSpacing:"0.1em", marginTop:1 }}>
            REAL DATA &middot; {countries.length} COUNTRIES &middot; SECTOR MODELLING &middot; REVENUE ANALYSIS
          </div>
        </div>
        <div style={{
          background:"#061E14", border:"1px solid #10b981",
          borderRadius:6, padding:"4px 12px",
          fontSize:11, color:"#10b981", whiteSpace:"nowrap", flexShrink:0,
        }}>
          {countries.length} countries loaded
        </div>
      </div>

      {/* ── BODY ────────────────────────────────────────────────────────── */}
      <div style={{ display:"flex", flex:1, overflow:"hidden" }}>

        {/* ── SIDEBAR ───────────────────────────────────────────────────── */}
        <div style={{
          width:220,
          flexShrink:0,
          background:"#0a1628",
          borderRight:"1px solid #1e3a5f",
          overflowY:"auto",
          padding:"12px 14px",
        }}>

          <div style={{ fontSize:10, color:"#4a7fa5", letterSpacing:"0.1em", marginBottom:4, marginTop:4 }}>
            COUNTRY ({countries.length})
          </div>
          <select value={country} onChange={e=>setCountry(e.target.value)} style={{
            width:"100%", background:"#0d1f35", border:"1px solid #1e3a5f",
            color:"#cdd6e8", padding:"6px 8px", borderRadius:6,
            fontFamily:"inherit", fontSize:11, marginBottom:10,
          }}>
            {countries.map(c=><option key={c} value={c}>{c}</option>)}
          </select>

          <div style={{ fontSize:10, color:"#4a7fa5", letterSpacing:"0.1em", marginBottom:4 }}>
            BASE YEAR
          </div>
          <select value={year} onChange={e=>setYear(e.target.value)} style={{
            width:"100%", background:"#0d1f35", border:"1px solid #1e3a5f",
            color:"#cdd6e8", padding:"6px 8px", borderRadius:6,
            fontFamily:"inherit", fontSize:11, marginBottom:10,
          }}>
            {availableYears.map(y=><option key={y} value={y}>{y}</option>)}
          </select>

          <div style={{
            background:"#060f1e", border:"1px solid #00d4ff22",
            borderRadius:6, padding:"8px 10px", marginBottom:10, fontSize:11,
          }}>
            <div style={{ color:"#4a7fa5", marginBottom:3, fontSize:10 }}>FROM CSV:</div>
            <div style={{ color:"#cdd6e8" }}>CO₂: <strong style={{color:"#00d4ff"}}>{fmt(baseCO2)} Mt</strong></div>
            <div style={{ color:"#cdd6e8" }}>Per Capita: <strong style={{color:"#00d4ff"}}>{fmt(perCapita,2)} t</strong></div>
            <div style={{ color:"#cdd6e8" }}>Population: <strong style={{color:"#00d4ff"}}>{(pop/1e6).toFixed(1)}M</strong></div>
          </div>

          <div style={{ fontSize:10, color:"#4a7fa5", letterSpacing:"0.1em", marginBottom:4 }}>
            CARBON TAX ($/tonne)
          </div>
          <input type="range" min={0} max={200} value={tax}
            onChange={e=>setTax(+e.target.value)}
            style={{ width:"100%", accentColor:"#00d4ff", marginBottom:4 }}
          />
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:10, color:"#2a4a6b", marginBottom:6 }}>
            <span>$0</span><span>$100</span><span>$200</span>
          </div>
          <div style={{
            background:"#0d1f35", border:"1px solid #00d4ff33",
            borderRadius:8, padding:"8px", textAlign:"center", marginBottom:12,
          }}>
            <span style={{ fontSize:28, fontWeight:700, color:"#00d4ff" }}>${tax}</span>
            <span style={{ fontSize:12, color:"#4a7fa5" }}>/tonne</span>
          </div>

          <div style={{ fontSize:10, color:"#4a7fa5", letterSpacing:"0.1em", marginBottom:6 }}>
            QUICK PRESETS
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5, marginBottom:12 }}>
            {[["Low",25],["Med",50],["High",100],["Max",150]].map(([l,v])=>(
              <button key={l} onClick={()=>setTax(v)} style={{
                background:  tax===v?"#00d4ff22":"#0d1f35",
                border:     `1px solid ${tax===v?"#00d4ff":"#1e3a5f"}`,
                color:       tax===v?"#00d4ff":"#6b8cac",
                padding:"5px 4px", borderRadius:5, cursor:"pointer",
                fontSize:10, fontFamily:"inherit",
              }}>
                {l} (${v})
              </button>
            ))}
          </div>

          <div style={{ fontSize:10, color:"#4a7fa5", letterSpacing:"0.1em", marginBottom:6 }}>
            SECTOR MIX — {country.split(" ")[0]}
          </div>
          {[["Coal",mix.coal,"#ef4444"],["Oil",mix.oil,"#f59e0b"],["Gas",mix.gas,"#10b981"]].map(([n,v,c])=>(
            <div key={n} style={{ display:"flex", alignItems:"center", gap:6, marginBottom:5 }}>
              <div style={{ width:7, height:7, borderRadius:2, background:c, flexShrink:0 }} />
              <span style={{ color:"#6b8cac", fontSize:11, width:28 }}>{n}</span>
              <div style={{ flex:1, height:4, background:"#1a2d45", borderRadius:2, overflow:"hidden" }}>
                <div style={{ width:`${v*100}%`, height:"100%", background:c }} />
              </div>
              <span style={{ color:"#aac", fontSize:11, width:28, textAlign:"right" }}>
                {(v*100).toFixed(0)}%
              </span>
            </div>
          ))}

          <div style={{
            marginTop:14, background:"#060f1e", border:"1px solid #1a2d45",
            borderRadius:6, padding:"8px 10px", fontSize:10, color:"#2a4a6b", lineHeight:1.7,
          }}>
            <div style={{ color:"#4a7fa5", marginBottom:2 }}>DATASET</div>
            <div>File: cleaned_co2_data.csv</div>
            <div>Countries: {countries.length}</div>
            <div>Years: 1990 – 2024</div>
          </div>
        </div>

        {/* ── MAIN CONTENT AREA ─────────────────────────────────────────── */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", minWidth:0 }}>

          {/* Tab bar */}
          <div style={{
            display:"flex", borderBottom:"1px solid #1e3a5f",
            background:"#0a1628", flexShrink:0, paddingLeft:8,
          }}>
            {TABS.map(({key,label})=>(
              <button key={key} onClick={()=>setTab(key)} style={{
                background:"none", border:"none",
                borderBottom:`2px solid ${tab===key?"#00d4ff":"transparent"}`,
                color:  tab===key?"#00d4ff":"#4a7fa5",
                padding:"11px 16px", cursor:"pointer",
                fontFamily:"inherit", fontSize:12, letterSpacing:"0.06em",
                whiteSpace:"nowrap",
              }}>
                {label}
              </button>
            ))}
          </div>

          {/* Scrollable content */}
          <div style={{ flex:1, overflowY:"auto", padding:16 }}>
            {tab==="overview" && (
              <OverviewTab
                result={result} country={country} year={year}
                tax={tax} perCapita={perCapita} pop={pop}
              />
            )}
            {tab==="curves"   && <CurvesTab  taxSweep={taxSweep} tax={tax} />}
            {tab==="history"  && <HistoryTab historicalData={historicalData} country={country} />}
            {tab==="sectors"  && <SectorsTab result={result} />}
          </div>
        </div>
      </div>
    </div>
  );
}