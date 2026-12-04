import React from 'react';
import { useMall } from '../context/MallContext';
import { VideoMallStage } from './VideoMallStage';
import { Atrium3DStage } from './Atrium3DStage';

export const MallEntranceStage: React.FC = () => {
  const { atriumMode } = useMall();

  return atriumMode === 'video' ? <VideoMallStage /> : <Atrium3DStage />;
};
