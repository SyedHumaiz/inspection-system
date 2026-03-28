import { Font } from '@react-pdf/renderer';

Font.register({
  family: 'Barlow',
  fonts: [
    { src: '/fonts/Barlow-Light.ttf',     fontWeight: 300 },
    { src: '/fonts/Barlow-Regular.ttf',   fontWeight: 400 },
    { src: '/fonts/Barlow-Medium.ttf',    fontWeight: 500 },
    { src: '/fonts/Barlow-SemiBold.ttf',  fontWeight: 600 },
    { src: '/fonts/Barlow-Bold.ttf',      fontWeight: 700 },
    { src: '/fonts/Barlow-ExtraBold.ttf', fontWeight: 800 },
    { src: '/fonts/Barlow-Black.ttf',     fontWeight: 900 },
  ],
});
