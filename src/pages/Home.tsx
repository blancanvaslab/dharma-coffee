import { useEffect } from 'react';
import Hero from '../components/Hero';
import Story from '../components/Story';
import Roastery from '../components/Roastery';
import Coffee from '../components/Coffee';
import Journal from '../components/Journal';
import Life from '../components/Life';
import Visit from '../components/Visit';
import { initMotion } from '../motion';

export default function Home() {
  // Every trigger and pin is created here and reverted when the visitor leaves for the journal
  useEffect(() => initMotion(), []);

  return (
    <>
      {/* Hero and atlas share one stage: the cup is the doorway into the story (story/journey.ts) */}
      <div className="opening">
        <div className="opening__stage">
          <Hero />
          <Story />
        </div>
      </div>
      <Roastery />
      <Coffee />
      {/* 05 The Space is hidden until rights-cleared café photography exists (content.ts `show`). */}
      <Journal />
      <Life />
      {/* 08 Guest voices is hidden until an attributable review with reuse permission exists. */}
      <Visit />
    </>
  );
}
