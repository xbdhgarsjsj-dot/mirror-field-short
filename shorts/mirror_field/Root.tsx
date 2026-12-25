import React from "react";
import { Composition } from "remotion";
import { MirrorField } from "./MirrorField";
import { FPS, FRAMES, HEIGHT, WIDTH } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition
      id="MirrorField"
      component={MirrorField}
      durationInFrames={FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ captions: true }}
    />
    <Composition
      id="MirrorFieldNoCaptions"
      component={MirrorField}
      durationInFrames={FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ captions: false }}
    />
  </>
);
