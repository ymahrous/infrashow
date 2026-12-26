'use client';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import after from '@/app/images/sample-infrared.jpg';
import before from '@/app/images/sample.jpg';

export const SAMPLE = before.src;
/** The welcome picture: drag to see what the app does before opening anything. */
export default function TrySample() {
  const [x, setX] = useState(50);
  return (
    <figure>
      <div className="try" style={{ '--x': `${x}%` } as CSSProperties}>
        <img src={before.src} width={before.width} height={before.height} alt="A drawn lakeside scene in colour: green trees, blue sky and a brick cottage" fetchPriority="high" />
        <img className="after" src={after.src} width={after.width} height={after.height} alt="The same scene in near-infrared: white trees and a dark sky" />
        <div className="handle" /><span className="tag in">Original</span><span className="tag out">Infrared</span>
        <input type="range" min={0} max={100} value={x} aria-label="Drag to compare the original with the infrared version" onChange={e => setX(+e.target.value)} />
      </div>
      <figcaption>Drag across the picture to compare. The scene is a drawing made for this site.</figcaption>
    </figure>
  );
}
