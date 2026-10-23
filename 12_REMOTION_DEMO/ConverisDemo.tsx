import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';

/**
 * ConverisDemo — 180s / 5,400 frames at 30fps.
 * Starter composition only: replace placeholder copy/panels with verified app captures.
 * Do not use placeholder panels to imply that tools or memory ran when they did not.
 */
const C = {
  bg: '#101820', panel: '#17232D', ink: '#F3F1EA', muted: '#AAB6BC',
  teal: '#71C7BE', amber: '#E7B567', coral: '#D98C86', line: '#31414A',
};
const scenes = [
  {from:0, dur:360, n:'01', kicker:'THE PROBLEM', title:'A result is not a mechanism.', body:'Measured outcome  ≠  proposed explanation', note:'Concept illustration — replace with approved design.'},
  {from:360, dur:480, n:'02', kicker:'THE QUESTION', title:'What did the studies actually test?', body:'Outcome • Mechanism • Evidence scope', note:'Use the real submitted question or label it illustrative.'},
  {from:840, dur:540, n:'03', kicker:'THE INVESTIGATION', title:'Search. Inspect. Verify.', body:'Query → literature tools → source inspection', note:'Replace with verified Omega trace; never fabricate events.'},
  {from:1380, dur:660, n:'04', kicker:'SOURCE PROVENANCE', title:'Every claim needs a trail.', body:'Finding • Source • Study context • Access type', note:'Replace with real source-backed claim and publication metadata.'},
  {from:2040, dur:660, n:'05', kicker:'MECHANISM AUDIT', title:'Follow each link in the chain.', body:'Intervention → mechanism → outcome', note:'Use actual status labels and supported relationships.'},
  {from:2700, dur:660, n:'06', kicker:'CONFLICT', title:'Disagreement deserves context.', body:'Population • Comparator • Endpoint • Timing', note:'Use a genuine conflict or say none was identified.'},
  {from:3360, dur:540, n:'07', kicker:'SESSION CONTINUITY', title:'Can the investigation continue?', body:'New session → retrieved prior state', note:'Show only a genuine memory retrieval event.'},
  {from:3900, dur:660, n:'08', kicker:'THE GAP', title:'Insufficient evidence is an answer.', body:'What was not measured? What is still missing?', note:'Ground gaps in inspected sources.'},
  {from:4560, dur:840, n:'09', kicker:'CONVERIS', title:'Follow the evidence.', body:'Keep the uncertainty visible.', note:'Research support, not medical advice.'},
];

function SceneCard({scene}:{scene:typeof scenes[number]}) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const opacity = interpolate(frame, [0, 18, scene.dur-14, scene.dur], [0,1,1,0], {extrapolateLeft:'clamp', extrapolateRight:'clamp', easing:Easing.inOut(Easing.quad)});
  const y = interpolate(frame, [0, 24], [24,0], {extrapolateLeft:'clamp', extrapolateRight:'clamp', easing:Easing.out(Easing.cubic)});
  const lineW = interpolate(frame, [8, 38], [0, 440], {extrapolateLeft:'clamp', extrapolateRight:'clamp'});
  return <AbsoluteFill style={{backgroundColor:C.bg, color:C.ink, fontFamily:'Inter, Arial, sans-serif', padding:'72px 96px', opacity}}>
    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', color:C.muted, fontSize:20, letterSpacing:3}}>
      <span>CONVERIS / RESEARCH STORY</span><span>{scene.n} / 09</span>
    </div>
    <div style={{position:'absolute', left:96, top:240, right:96, transform:`translateY(${y}px)`}}>
      <div style={{fontSize:22, letterSpacing:4, color:C.teal, marginBottom:24}}>{scene.kicker}</div>
      <div style={{fontSize:68, fontWeight:650, lineHeight:1.08, maxWidth:1420}}>{scene.title}</div>
      <div style={{height:3, width:lineW, backgroundColor:C.teal, marginTop:34, marginBottom:28}} />
      <div style={{fontSize:32, lineHeight:1.35, color:C.muted, maxWidth:1380}}>{scene.body}</div>
    </div>
    <div style={{position:'absolute', bottom:70, left:96, right:96, borderTop:`1px solid ${C.line}`, paddingTop:18, fontSize:18, color:C.muted}}>{scene.note}</div>
    <div style={{position:'absolute', bottom:28, left:96, height:4, width:`${Math.min(100, ((scene.from+frame)/(180*fps))*100)}%`, backgroundColor:C.teal}} />
  </AbsoluteFill>;
}

export const ConverisDemo: React.FC = () => {
  return <AbsoluteFill style={{backgroundColor:C.bg}}>
    {scenes.map((scene) => <Sequence key={scene.n} from={scene.from} durationInFrames={scene.dur}>
      <SceneCard scene={scene} />
    </Sequence>)}
    {/* Uncomment after placing final audio files in public/assets and verifying sync. */}
    {/* <Audio src={staticFile('assets/voiceover.wav')} /> */}
    {/* <Audio src={staticFile('assets/music-bed.wav')} volume={0.12} /> */}
  </AbsoluteFill>;
};
