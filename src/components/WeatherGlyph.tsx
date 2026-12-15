import React from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import { WeatherIconKey } from '../services/openMeteo';

interface WeatherGlyphProps {
  iconKey: WeatherIconKey;
  className?: string;
  style?: React.CSSProperties;
}

export const WeatherGlyph: React.FC<WeatherGlyphProps> = ({ iconKey, className, style }) => {
  switch (iconKey) {
    case 'sun':
      return <Sun className={className} style={style} />;
    case 'moon':
      return <Moon className={className} style={style} />;
    case 'partly-cloudy':
      return <CloudSun className={className} style={style} />;
    case 'cloudy':
      return <Cloud className={className} style={style} />;
    case 'fog':
      return <CloudFog className={className} style={style} />;
    case 'drizzle':
      return <CloudDrizzle className={className} style={style} />;
    case 'rain':
      return <CloudRain className={className} style={style} />;
    case 'snow':
      return <CloudSnow className={className} style={style} />;
    case 'storm':
      return <CloudLightning className={className} style={style} />;
  }
};
