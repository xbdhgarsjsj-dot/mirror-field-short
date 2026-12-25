import React from "react";
import { Composition } from "remotion";
import { MirrorField, type MirrorFieldProps } from "./MirrorField";
import { FPS, FRAMES, HEIGHT, WIDTH } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition<MirrorFieldProps>
      id="MirrorField"
      component={MirrorField}
      durationInFrames={FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ captions: true }}
    />
    <Composition<MirrorFieldProps>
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
