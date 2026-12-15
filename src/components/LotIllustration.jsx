const X0 = 18, BW = 47.7, bx = (i) => X0 + i * BW
const MINT = '#4ee3b5', LINE = '#3b4f7d', EDGE = '#5a70a3'
function Car({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-11" y="-26" width="22" height="52" rx="9" fill="#0a1222" stroke="#dbe5f8" strokeOpacity=".85" strokeWidth="1.2" />
      <rect x="-8" y="-15" width="16" height="9" rx="2.5" fill="#2c4a86" />
      <rect x="-8" y="-4" width="16" height="12" rx="3" fill="#121f3b" stroke="#5a74ad" strokeWidth=".6" />
      <rect x="-8" y="10" width="16" height="7" rx="2.5" fill="#2c4a86" />
      <rect x="-14" y="-12" width="3" height="5" rx="1" fill="#0a1222" stroke="#dbe5f8" strokeOpacity=".7" strokeWidth=".7" />
      <rect x="11" y="-12" width="3" height="5" rx="1" fill="#0a1222" stroke="#dbe5f8" strokeOpacity=".7" strokeWidth=".7" />
      <rect x="-9" y="-25" width="4" height="2" rx="1" fill="#9db6f5" /><rect x="5" y="-25" width="4" height="2" rx="1" fill="#9db6f5" />
    </g>
  )
}
const rows = [{ y: 14, cars: [0, 4], pick: 2, hatch: 20 }, { y: 110, cars: [1, 5], pick: 4, hatch: 164 }]
const Plus = ({ x, y }) => <path d={`M${x - 4} ${y}h8M${x} ${y - 4}v8`} stroke={LINE} strokeWidth=".8" />
const Dim = ({ y }) => <path d={`M${X0} ${y}H${X0 + 6 * BW}M${X0} ${y - 3}v6M${X0 + 6 * BW} ${y - 3}v6`} stroke="#7d8fb5" strokeWidth=".8" fill="none" />
export default function LotIllustration() {
  return (
    <svg className="lg-lot" viewBox="0 0 322 192" aria-hidden="true" focusable="false">
      <defs><pattern id="lg-grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="#22345a" strokeWidth=".5" /></pattern></defs>
      <rect y="12" width="322" height="168" fill="url(#lg-grid)" />
      <Plus x="0" y="14" /><Plus x="322" y="14" /><Plus x="0" y="178" /><Plus x="322" y="178" /><Plus x="161" y="188" />
      <Dim y="4" /><Dim y="9" /><Dim y="183" /><Dim y="188" />
      {rows.map((r) => (
        <g key={r.y}>
          <rect x={X0} y={r.y} width={6 * BW} height="64" fill="#0f1b33" fillOpacity=".55" stroke={EDGE} strokeWidth="1" />
          {[1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${bx(i)} ${r.y}v64`} stroke={LINE} strokeWidth="1" />)}
          <rect x={bx(r.pick)} y={r.y} width={BW} height="64" fill="#5b7cff" fillOpacity=".2" stroke="#7f9cff" strokeWidth="1.5" />
          {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${bx(r.pick) + 6 + k * 4} ${r.y + (r.hatch < 100 ? 11 : 58)}l3 -5`} stroke="#9db6f5" strokeWidth="1" />)}
          {r.cars.map((i) => <Car key={i} x={bx(i) + BW / 2} y={r.y + 32} />)}
        </g>
      ))}
      <path d={`M${X0} 14h10M${X0 + 6 * BW - 10} 14h10`} stroke={MINT} strokeWidth="1.6" />
      <path d="M0 94H140M188 94H322" stroke="#7385ad" strokeWidth="1.2" strokeDasharray="6 6" />
      <path d="M146 94H176M170 89l6 5-6 5" stroke={MINT} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
