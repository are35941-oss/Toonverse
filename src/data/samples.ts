import { SampleVideo } from '../types/studio';

/**
 * Verified HTTP 200 Creative Commons Blender Foundation open-movie streams.
 * All three include rich pre-timed English & Hindi demo subtitle cues so
 * live AI Hindi Dub voiceover works out of the box.
 */
export const SAMPLE_VIDEOS: SampleVideo[] = [
  {
    id: 'big-buck-bunny',
    title: 'Big Buck Bunny',
    studio: 'Blender Foundation',
    license: 'Creative Commons Attribution 3.0',
    year: 2008,
    durationLabel: '0:33 Trailer',
    formatLabel: 'MP4 · H.264',
    videoUrl: 'https://media.w3.org/2010/05/bunny/trailer.mp4',
    thumbnailUrl: '/src/assets/images/studio_big_buck_bunny_1798211750406.jpg',
    synopsis:
      'A gentle giant rabbit wakes up to a peaceful sunlit forest morning until three mischievous woodland rodents push his patience too far.',
    cues: [
      {
        id: 'bbb-1',
        startTime: 1.0,
        endTime: 5.5,
        englishText: 'Good morning! Welcome to the peaceful green forest of Big Buck Bunny.',
        hindiText: 'सुप्रभात! बिग बक बनी के इस शांत और हरे-भरे जंगल में आपका स्वागत है।',
      },
      {
        id: 'bbb-2',
        startTime: 6.2,
        endTime: 10.5,
        englishText: 'Every sunrise brings warm golden rays and fluttering butterflies.',
        hindiText: 'हर सूर्योदय यहाँ सुनहरी धूप और रंग-बिरंगी तितलियाँ लेकर आता है।',
      },
      {
        id: 'bbb-3',
        startTime: 11.2,
        endTime: 15.8,
        englishText: 'Our giant fluffy hero just wants to relax and enjoy nature.',
        hindiText: 'हमारा प्यारा विशाल खरगोश बस आराम से प्रकृति का आनंद लेना चाहता है।',
      },
      {
        id: 'bbb-4',
        startTime: 16.5,
        endTime: 21.0,
        englishText: 'Watch out! Three naughty rodents are sneaking through the tall grass.',
        hindiText: 'सावधान! तीन शरारती गिलहरियाँ लंबी घास के पीछे से चुपके से आ रही हैं।',
      },
      {
        id: 'bbb-5',
        startTime: 21.8,
        endTime: 26.5,
        englishText: 'Enough is enough! Now it is time for a clever forest comeback.',
        hindiText: 'बस बहुत हुआ! अब उन्हें एक ज़बरदस्त सबक सिखाने का वक्त आ गया है।',
      },
      {
        id: 'bbb-6',
        startTime: 27.2,
        endTime: 32.0,
        englishText: 'Get ready for laughter and adventure in Hindi!',
        hindiText: 'हँसी और रोमांच के इस सफ़र के लिए तैयार हो जाइए!',
      },
    ],
  },
  {
    id: 'sintel',
    title: 'Sintel',
    studio: 'Blender Foundation',
    license: 'Creative Commons Attribution 3.0',
    year: 2010,
    durationLabel: '0:52 Trailer',
    formatLabel: 'MP4 · H.264',
    videoUrl: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    thumbnailUrl: '/src/assets/images/studio_sintel_dragon_1798211750400.jpg',
    synopsis:
      'A lonely young woman travels across harsh frozen peaks and ancient desert cities searching for Scales, the baby dragon she once nursed back to health.',
    cues: [
      {
        id: 'sin-1',
        startTime: 1.5,
        endTime: 6.5,
        englishText: 'Across the silent frozen mountains, a lone traveler begins her quest.',
        hindiText: 'इन शांत और बर्फीले पहाड़ों के पार, एक अकेली यात्री अपनी खोज शुरू करती है।',
      },
      {
        id: 'sin-2',
        startTime: 7.5,
        endTime: 13.0,
        englishText: 'Have you seen my little dragon? He flew away in the dark storm.',
        hindiText: 'क्या तुमने मेरे छोटे ड्रैगन को देखा है? वह उस अंधेरे तूफान में उड़ गया था।',
      },
      {
        id: 'sin-3',
        startTime: 14.0,
        endTime: 19.5,
        englishText: 'Every road is dangerous, yet her courage never fades.',
        hindiText: 'हर रास्ता बेहद खतरनाक है, लेकिन उसका हौसला कभी कम नहीं होता।',
      },
      {
        id: 'sin-4',
        startTime: 21.0,
        endTime: 27.0,
        englishText: 'Wait! A shadow moves high above the rocky canyon.',
        hindiText: 'रुको! इन ऊँची चट्टानों के ऊपर एक बड़ी परछाई दिखाई दे रही है।',
      },
      {
        id: 'sin-5',
        startTime: 28.5,
        endTime: 34.5,
        englishText: 'Stay sharp and hold your staff tight. A fierce guardian approaches!',
        hindiText: 'सावधान रहना! एक शक्तिशाली रक्षक हमारी तरफ़ बढ़ रहा है।',
      },
      {
        id: 'sin-6',
        startTime: 36.0,
        endTime: 42.5,
        englishText: 'Some bonds cannot be broken by distance or time.',
        hindiText: 'कुछ रिश्ते दूरी और समय के साथ भी कभी नहीं टूटते।',
      },
      {
        id: 'sin-7',
        startTime: 44.0,
        endTime: 50.0,
        englishText: 'This is Sintel — an epic fantasy tale in AI Hindi Dub.',
        hindiText: 'यह है सिंटेल — एक महाकाव्य कल्पनाशील कहानी, अब हिंदी में।',
      },
    ],
  },
  {
    id: 'tears-of-steel',
    title: 'Tears of Steel',
    studio: 'Blender Foundation',
    license: 'Creative Commons Attribution 3.0',
    year: 2012,
    durationLabel: '720p Open Movie',
    formatLabel: 'MOV · 720p',
    videoUrl: 'https://download.blender.org/demo/movies/ToS/tears_of_steel_720p.mov',
    thumbnailUrl: '/src/assets/images/studio_tears_of_steel_1798211751791.jpg',
    synopsis:
      'In a futuristic rain-soaked Amsterdam overrun by rogue machines, a team of resistance fighters and scientists attempt one daring memory experiment to save humanity.',
    cues: [
      {
        id: 'tos-1',
        startTime: 1.5,
        endTime: 6.5,
        englishText: 'Welcome to future Amsterdam, where rain meets glowing steel.',
        hindiText: 'भविष्य के एम्स्टर्डम में आपका स्वागत है, जहाँ बारिश और तकनीक टकराते हैं।',
      },
      {
        id: 'tos-2',
        startTime: 7.5,
        endTime: 12.8,
        englishText: 'All drone scanners are active above the bridge. Stay hidden!',
        hindiText: 'पुल के ऊपर सभी ड्रोन स्कैनर सक्रिय हैं। अपनी जगह पर छुपे रहो!',
      },
      {
        id: 'tos-3',
        startTime: 14.0,
        endTime: 19.5,
        englishText: 'We only have one chance to rewrite the memory core.',
        hindiText: 'हमारे पास मेमोरी कोर को बदलने का केवल एक ही मौका है।',
      },
      {
        id: 'tos-4',
        startTime: 21.0,
        endTime: 26.5,
        englishText: 'System online! Power levels are climbing fast.',
        hindiText: 'सिस्टम ऑनलाइन है! ऊर्जा का स्तर तेज़ी से ऊपर जा रहा है।',
      },
      {
        id: 'tos-5',
        startTime: 28.0,
        endTime: 34.0,
        englishText: 'Remember what happened on the bridge before everything changed.',
        hindiText: 'याद करो सब कुछ बदलने से पहले उस पुल पर क्या हुआ था।',
      },
    ],
  },
];
