export const ExperienceModesPanel = () => {
  return (
    <div className='pointer-events-auto absolute right-3 top-[320px] z-20 w-[260px] rounded-xl border border-slate-700/80 bg-slate-950/82 p-3 text-slate-100 shadow-2xl backdrop-blur-xl md:right-4 md:top-[336px]'>
      <p className='text-[11px] uppercase tracking-[0.2em] text-fuchsia-200'>AR / VR Readiness</p>
      <div className='mt-2 space-y-1 text-[11px] text-slate-200'>
        <p>Web mode: ready now.</p>
        <p>AR mode: tabletop architecture ready (asset optimization pending).</p>
        <p>VR mode: interaction flow designed (controller rig pending).</p>
      </div>
      <div className='mt-2 rounded-md border border-slate-800 bg-black/25 p-2 text-[10px] text-slate-300'>
        Enable after final production models, LODs, and interaction QA are delivered.
      </div>
    </div>
  )
}
