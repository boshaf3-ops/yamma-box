/* أبو الحروف: معلّم النينجا. ما يتكلم بصوت، كلامه بالفقاعة */
export function abu(mood = 'ok') {
  const eyes = mood === 'happy'
    ? '<path d="M92 108q9-10 18 0M130 108q9-10 18 0" fill="none" stroke="#2a1410" stroke-width="4.5" stroke-linecap="round"/>'
    : '<g class="eyes"><ellipse cx="101" cy="107" rx="7.5" ry="8.5" fill="#fff"/><ellipse cx="139" cy="107" rx="7.5" ry="8.5" fill="#fff"/><circle cx="102" cy="108" r="4.6" fill="#2a1410"/><circle cx="138" cy="108" r="4.6" fill="#2a1410"/><circle cx="103.6" cy="106" r="1.5" fill="#fff"/><circle cx="139.6" cy="106" r="1.5" fill="#fff"/></g>';
  const brow = mood === 'sad' ? '<path d="M86 96q14-2 26-11M154 96q-14-2-26-11" />' : '<path d="M86 92q13-10 27-2M154 92q-13-10-27-2" />';
  const mouth = mood === 'sad' ? '<path d="M108 149q12-8 24 0" fill="none" stroke="#7a2a20" stroke-width="4" stroke-linecap="round"/>' : '<path d="M106 141q14 18 28 0q-14 5-28 0z" fill="#7a1f22" stroke="#5a1512" stroke-width="1.5"/>';
  return `<svg class="abu" viewBox="0 0 260 350" aria-label="أبو الحروف">
<defs>
<linearGradient id="th" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfd6e6"/><stop offset=".35" stop-color="#fff"/><stop offset=".75" stop-color="#f2f4fa"/><stop offset="1" stop-color="#b9c1d6"/></linearGradient>
<linearGradient id="rd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4455"/><stop offset="1" stop-color="#a80f24"/></linearGradient>
<linearGradient id="bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#b9c8dc"/><stop offset="1" stop-color="#6b7b98"/></linearGradient>
<radialGradient id="sk" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#f6c79c"/><stop offset="1" stop-color="#d89466"/></radialGradient>
<pattern id="gh" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#fbfaf7"/><path d="M0 5h10M5 0v10" stroke="#d11f35" stroke-width="2.2"/></pattern>
</defs>
<ellipse cx="128" cy="336" rx="86" ry="11" fill="#000" opacity=".35"/>
<g class="body">
<path d="M84 318q18-8 34 2q2 12-18 13q-20 0-16-15zM142 320q16-10 34-2q4 15-16 15q-20-1-18-13z" fill="#6b3a1e" stroke="#2a140a" stroke-width="3"/>
<path d="M82 180q6-20 34-24h28q28 4 34 24l18 138q-66 18-132 0z" fill="url(#th)" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M130 165v62M108 268l-8 46M152 268l8 46" stroke="#aab2c8" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M73 232q57 14 114 0l3 24q-60 16-120 0z" fill="url(#rd)" stroke="#4a0812" stroke-width="3"/>
<path d="M160 250l16 52-14-4-4 12-14-56z" fill="url(#rd)" stroke="#4a0812" stroke-width="3" stroke-linejoin="round"/>
<circle cx="155" cy="248" r="12" fill="url(#rd)" stroke="#4a0812" stroke-width="3"/>
<circle cx="104" cy="205" r="19" fill="#ffd23f" stroke="#7a4a00" stroke-width="3.5"/><text x="104" y="215" font-family="HN,Cairo" font-weight="900" font-size="30" text-anchor="middle" fill="#7a1420">أ</text>
<g class="wave"><path d="M90 180q-34-2-48-34l19-13q12 24 38 24z" fill="url(#th)" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><path d="M41 146q-16-10-11-28q2-8 8-5l3 12 1-19q8-6 10 2v18l7-14q8-3 8 6l-7 20q-6 12-19 8z" fill="url(#sk)" stroke="#5a2e18" stroke-width="3" stroke-linejoin="round"/></g>
<g><path d="M213 238q34-58 20-146q-4 62-42 136z" fill="url(#bl)" stroke="#2b2233" stroke-width="3" stroke-linejoin="round"/><path d="M186 224l36 20" stroke="#e8b530" stroke-width="10" stroke-linecap="round"/><path d="M200 238l-10 22" stroke="#5a2a14" stroke-width="12" stroke-linecap="round"/><circle cx="189" cy="264" r="6" fill="#e8b530"/>
<path d="M170 180q28 8 42 48l-22 15q-8-24-30-31z" fill="url(#th)" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/><circle cx="199" cy="242" r="13" fill="url(#sk)" stroke="#5a2e18" stroke-width="3"/></g>
<g class="head">
<path d="M70 108q-8-76 60-76t60 76l20 70q-26 14-42-8l-8-58h-60l-8 58q-16 22-42 8z" fill="url(#gh)" stroke="#2b2233" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M82 98q0-36 48-36t48 36q2 44-18 58q-30 18-60 0q-20-14-18-58z" fill="url(#sk)" stroke="#5a2e18" stroke-width="3"/>
<path d="M76 92q10-46 54-46t54 46q-54-28-108 0z" fill="url(#gh)" stroke="#2b2233" stroke-width="3"/>
<path d="M80 66q50-24 100 0M78 78q52-24 104 0" fill="none" stroke="#17121a" stroke-width="9" stroke-linecap="round"/>
<g fill="none" stroke="#fdfdfd" stroke-width="7.5" stroke-linecap="round">${brow}</g>
${eyes}
<g fill="none" stroke="#c79a22" stroke-width="3"><circle cx="101" cy="108" r="15"/><circle cx="139" cy="108" r="15"/><path d="M116 106q4-4 8 0M86 106l-6-3M154 106l6-3"/></g>
<path d="M84 126q4 74 46 84q42-10 46-84q-12 22-30 16q-8 8-16 8t-16-8q-18 6-30-16z" fill="#fbfbff" stroke="#8d93ad" stroke-width="3" stroke-linejoin="round"/>
<path d="M108 170q4 18 14 28M152 170q-4 18-14 28M130 176v26" fill="none" stroke="#c4cadf" stroke-width="3" stroke-linecap="round"/>
${mouth}
<path d="M130 132q-10 14-36 6q10 22 36 6q26 16 36-6q-26 8-36-6z" fill="#fff" stroke="#8d93ad" stroke-width="2.5" stroke-linejoin="round"/>
<ellipse cx="130" cy="124" rx="11" ry="9.5" fill="#d99064" stroke="#8a4a2a" stroke-width="2"/>
</g></g></svg>`;
}
