import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// 3D is drawn by the graphics card (ANGLE), not by the software rasteriser.
// No GPU on the machine -> replace "angle" with "swangle".
// Linux with a GPU -> "angle-egl".
Config.setChromiumOpenGlRenderer("angle");

// Heavy WebGL scenes: every render tab holds its own copy of the scene in VRAM.
// Lower this if the render crashes or frames come out black.
// Config.setConcurrency(2);
