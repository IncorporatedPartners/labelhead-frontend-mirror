/**
 * Curated rivalry data sourced from HotNewHipHop beef feed.
 * https://www.hotnewhiphop.com/articles/beef
 *
 * Each pairing maps a real HNHH article to a RivalrySnapshot
 * so the Rivalry Intelligence page stays current with active beefs.
 */
import type {
  RivalrySnapshot,
  RivalryIntelligenceResponse,
} from '../lib/api';

/* ------------------------------------------------------------------ */
/*  Helper to build an artist stub for rivalries                      */
/* ------------------------------------------------------------------ */

interface ArtistStub {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  listeners: number;
  listenersDelta: number;
  previousListenersDelta: number;
  ownershipPct: number;
  narrativeContribution: number;
  narrativeDelta: number;
  signalScore: number;
  position: 'leader' | 'challenger';
}

const artist = (
  id: string,
  name: string,
  listeners: number,
  opts: Partial<ArtistStub> = {},
): ArtistStub => ({
  id,
  slug: id,
  name,
  imageUrl: null,
  listeners,
  listenersDelta: 0,
  previousListenersDelta: 0,
  ownershipPct: 0,
  narrativeContribution: 50,
  narrativeDelta: 0,
  signalScore: 60,
  position: 'leader',
  ...opts,
});

/* ------------------------------------------------------------------ */
/*  HNHH Beef Rivalries                                               */
/* ------------------------------------------------------------------ */

const NOW = '2026-04-05T12:00:00Z';

export const HNHH_RIVALRIES: RivalrySnapshot[] = [
  /* ---- 1. 50 Cent vs Jay-Z ---- */
  {
    id: 'hnhh-50cent-jayz',
    slug: '50cent-vs-jayz',
    classification: 'conflict',
    status: 'live',
    confidence: 'high',
    intensityScore: 72,
    freshnessHours: 2,
    freshnessLabel: 'Just now',
    latestSignalAt: '2026-04-05T10:00:00Z',
    whyNow:
      '50 Cent is publicly flexing streaming numbers over Jay-Z, reigniting their long-running competitive tension. The shade was direct and calculated — streaming dominance as a proxy for cultural relevance.',
    momentumTakeaway:
      '50 Cent\'s narrative energy is spiking. Jay-Z remains steady but the streaming comparison creates a clear momentum divergence worth watching.',
    leader: {
      artistId: '50-cent',
      artistName: '50 Cent',
      reason: 'Initiated the provocation and controls the current news cycle.',
    },
    marketCall: {
      stance: 'watch',
      label: 'Monitor',
      focusedArtistId: '50-cent',
      reason: 'Narrative-driven spike — watch for sustained engagement before adding.',
    },
    support: {
      sharedStories: 1,
      narrativeEvents: 2,
      directSignals: 1,
      corroboratingSources: 1,
    },
    artists: [
      artist('50-cent', '50 Cent', 28_400_000, {
        signalScore: 74,
        listenersDelta: 320_000,
        narrativeContribution: 68,
        narrativeDelta: 12,
        position: 'leader',
      }),
      artist('jay-z', 'Jay-Z', 32_400_000, {
        signalScore: 58,
        listenersDelta: 80_000,
        narrativeContribution: 32,
        narrativeDelta: -4,
        position: 'challenger',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-50cent-jayz-1',
        kind: 'story',
        headline: '50 Cent Seems To Shade Jay-Z While Flexing Streaming Success Over Opps',
        summary:
          '50 Cent boasts about streaming dominance and extends rivalry taunts toward Jay-Z in the competitive numbers game.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/987526-50-cent-shade-jay-z-flexing-streaming-success',
        publishedAt: '2026-04-05T10:00:00Z',
        freshnessHours: 2,
        typeLabel: 'Beef Report',
        tier: 2,
      },
    ],
  },

  /* ---- 2. Asian Doll vs Gucci Mane ---- */
  {
    id: 'hnhh-asiandoll-guccimane',
    slug: 'asiandoll-vs-guccimane',
    classification: 'conflict',
    status: 'live',
    confidence: 'high',
    intensityScore: 78,
    freshnessHours: 3,
    freshnessLabel: 'Just now',
    latestSignalAt: '2026-04-05T09:00:00Z',
    whyNow:
      'Asian Doll is publicly slamming Gucci Mane and 1017 Records over Pooh Shiesty allegations. This is a label dispute escalating into personal conflict — the kind of tension that drives narrative momentum hard.',
    momentumTakeaway:
      'Gucci Mane\'s label brand takes a hit when artists go public with grievances. Asian Doll gains narrative attention. Both artists see signal spikes from different angles.',
    leader: {
      artistId: 'asian-doll',
      artistName: 'Asian Doll',
      reason: 'Driving the public narrative; controlling the story with direct allegations.',
    },
    marketCall: {
      stance: 'add',
      label: 'Speculative add',
      focusedArtistId: 'asian-doll',
      reason: 'Label beefs generate sustained coverage. Asian Doll benefits from underdog narrative.',
    },
    support: {
      sharedStories: 1,
      narrativeEvents: 2,
      directSignals: 2,
      corroboratingSources: 1,
    },
    artists: [
      artist('asian-doll', 'Asian Doll', 3_200_000, {
        signalScore: 71,
        listenersDelta: 180_000,
        narrativeContribution: 72,
        narrativeDelta: 18,
        position: 'leader',
      }),
      artist('gucci-mane', 'Gucci Mane', 16_800_000, {
        signalScore: 52,
        listenersDelta: 40_000,
        narrativeContribution: 28,
        narrativeDelta: -6,
        position: 'challenger',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-asiandoll-gucci-1',
        kind: 'story',
        headline: 'Asian Doll Slams Gucci Mane & 1017 Records Amid Pooh Shiesty Allegations',
        summary:
          'Asian Doll criticizes her former label and Gucci Mane following allegations involving Pooh Shiesty.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/987508-asian-doll-slams-gucci-mane-1017-records-pooh-shiesty-allegations',
        publishedAt: '2026-04-05T09:00:00Z',
        freshnessHours: 3,
        typeLabel: 'Beef Report',
        tier: 2,
      },
    ],
  },

  /* ---- 3. Cardi B vs BIA ---- */
  {
    id: 'hnhh-cardib-bia',
    slug: 'cardib-vs-bia',
    classification: 'conflict',
    status: 'live',
    confidence: 'high',
    intensityScore: 85,
    freshnessHours: 18,
    freshnessLabel: 'Today',
    latestSignalAt: '2026-04-04T14:00:00Z',
    whyNow:
      'Cardi B performed a diss track aimed at BIA during her Boston tour stop — BIA\'s home state. The performative escalation is deliberate and signals this beef is intensifying, not cooling.',
    momentumTakeaway:
      'Both artists benefit from the rivalry cycle. Cardi\'s touring narrative is amplified. BIA gets name recognition at a national level. This is the most active female rap beef right now.',
    leader: {
      artistId: 'cardi-b',
      artistName: 'Cardi B',
      reason: 'Took the beef to BIA\'s home turf with a live diss track performance.',
    },
    marketCall: {
      stance: 'add',
      label: 'Dual add',
      focusedArtistId: null,
      reason: 'Both artists gain from this cycle. BIA is the higher-upside play as the challenger.',
    },
    support: {
      sharedStories: 2,
      narrativeEvents: 3,
      directSignals: 3,
      corroboratingSources: 2,
    },
    artists: [
      artist('cardi-b', 'Cardi B', 41_800_000, {
        signalScore: 82,
        listenersDelta: 1_200_000,
        narrativeContribution: 58,
        narrativeDelta: 8,
        position: 'leader',
      }),
      artist('bia', 'BIA', 500_000, {
        signalScore: 68,
        listenersDelta: 340_000,
        narrativeContribution: 42,
        narrativeDelta: 14,
        position: 'challenger',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-cardib-bia-1',
        kind: 'story',
        headline: 'Cardi B Tells Fans To Leave BIA Alone After Performing Diss Track In Her State',
        summary:
          'Cardi B performs a diss track during her Boston tour stop, asserting she can handle the rivalry independently.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/987479-cardi-b-tells-fans-leave-bia-alone-performing-diss-track-in-her-state',
        publishedAt: '2026-04-04T14:00:00Z',
        freshnessHours: 18,
        typeLabel: 'Beef Report',
        tier: 1,
      },
    ],
  },

  /* ---- 4. Domani vs 50 Cent ---- */
  {
    id: 'hnhh-domani-50cent',
    slug: 'domani-vs-50cent',
    classification: 'conflict',
    status: 'live',
    confidence: 'medium',
    intensityScore: 65,
    freshnessHours: 20,
    freshnessLabel: 'Today',
    latestSignalAt: '2026-04-04T10:00:00Z',
    whyNow:
      'Domani (T.I.\'s son) dropped a full diss track music video "Firebug" aimed at 50 Cent on his album "Hot Seat." This is a generational escalation — the next generation reigniting their parents\' era of beef.',
    momentumTakeaway:
      'Domani is a low-ownership wildcard getting outsized attention by picking a fight with a heavyweight. 50 Cent hasn\'t responded yet — if he does, Domani\'s signal explodes.',
    leader: {
      artistId: 'domani',
      artistName: 'Domani',
      reason: 'Released a dedicated diss track and music video — he initiated and controls this cycle.',
    },
    marketCall: {
      stance: 'watch',
      label: 'High-risk watch',
      focusedArtistId: 'domani',
      reason: 'If 50 responds, Domani becomes a narrative magnet. Speculative until then.',
    },
    support: {
      sharedStories: 1,
      narrativeEvents: 1,
      directSignals: 2,
      corroboratingSources: 1,
    },
    artists: [
      artist('domani', 'Domani', 420_000, {
        signalScore: 58,
        listenersDelta: 95_000,
        narrativeContribution: 64,
        narrativeDelta: 22,
        position: 'leader',
      }),
      artist('50-cent', '50 Cent', 28_400_000, {
        signalScore: 48,
        listenersDelta: 120_000,
        narrativeContribution: 36,
        narrativeDelta: 2,
        position: 'challenger',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-domani-50-1',
        kind: 'story',
        headline: 'Domani Reignites 50 Cent Beef With Music Video For \'Firebug\' Diss Track',
        summary:
          'T.I.\'s son releases diss track "Firebug" on his album "Hot Seat," reviving conflict with 50 Cent.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/987447-domani-50-cent-beef-music-video-firebug-diss-track',
        publishedAt: '2026-04-04T10:00:00Z',
        freshnessHours: 20,
        typeLabel: 'Beef Report',
        tier: 2,
      },
    ],
  },

  /* ---- 5. Meek Mill vs Drake ---- */
  {
    id: 'hnhh-meekmill-drake',
    slug: 'meekmill-vs-drake',
    classification: 'narrative',
    status: 'watch',
    confidence: 'high',
    intensityScore: 42,
    freshnessHours: 48,
    freshnessLabel: '2 days ago',
    latestSignalAt: '2026-04-03T12:00:00Z',
    whyNow:
      'Meek Mill is publicly reflecting on his decade-old Drake beef, revealing earnings since the feud to counter narratives about his career decline. It\'s a legacy narrative resurface, not a new escalation.',
    momentumTakeaway:
      'Low immediate momentum impact but keeps the rivalry in cultural memory. Meek is using the beef as a brand asset. Drake is passive in this cycle.',
    leader: {
      artistId: 'meek-mill',
      artistName: 'Meek Mill',
      reason: 'Reframing the beef narrative on his terms — controlling the retrospective.',
    },
    marketCall: {
      stance: 'watch',
      label: 'Legacy narrative',
      focusedArtistId: null,
      reason: 'No fresh escalation. Narrative value only — don\'t roster based on this alone.',
    },
    support: {
      sharedStories: 1,
      narrativeEvents: 1,
      directSignals: 0,
      corroboratingSources: 1,
    },
    artists: [
      artist('meek-mill', 'Meek Mill', 18_200_000, {
        signalScore: 52,
        listenersDelta: 60_000,
        narrativeContribution: 62,
        narrativeDelta: 6,
        position: 'leader',
      }),
      artist('drake', 'Drake', 85_200_000, {
        signalScore: 44,
        listenersDelta: -180_000,
        narrativeContribution: 38,
        narrativeDelta: -2,
        position: 'challenger',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-meek-drake-1',
        kind: 'story',
        headline: 'Meek Mill Reveals How Much He\'s Made Since His Drake Beef A Decade Ago',
        summary:
          'Meek Mill demonstrates financial success since the decade-old Drake feud to counter claims of declining relevance.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/987370-meek-mill-flexes-earnings-since-drake-beef',
        publishedAt: '2026-04-03T12:00:00Z',
        freshnessHours: 48,
        typeLabel: 'Beef Report',
        tier: 2,
      },
    ],
  },

  /* ---- 6. Drake vs Kendrick Lamar ---- */
  {
    id: 'hnhh-drake-kendrick',
    slug: 'drake-vs-kendrick',
    classification: 'narrative',
    status: 'live',
    confidence: 'high',
    intensityScore: 68,
    freshnessHours: 192,
    freshnessLabel: 'This week',
    latestSignalAt: '2026-03-28T14:00:00Z',
    whyNow:
      'Two fresh angles: J. Cole publicly expressed confusion over Kendrick\'s diss, hoping for reconciliation. Meanwhile Drake\'s legal battle with UMG over "Not Like Us" continues. The beef has entered its institutional phase.',
    momentumTakeaway:
      'Drake\'s legal strategy against UMG keeps this rivalry in news cycles even without new music. Kendrick\'s cultural momentum remains elevated. J. Cole\'s commentary adds a third-party narrative layer.',
    leader: {
      artistId: 'kendrick-lamar',
      artistName: 'Kendrick Lamar',
      reason: 'Cultural consensus and streaming momentum remain strongly in Kendrick\'s favor.',
    },
    marketCall: {
      stance: 'add',
      label: 'Kendrick premium holds',
      focusedArtistId: 'kendrick-lamar',
      reason: 'Legal drama extends the news cycle. Kendrick\'s sustained dominance is the rostering edge.',
    },
    support: {
      sharedStories: 2,
      narrativeEvents: 3,
      directSignals: 1,
      corroboratingSources: 3,
    },
    artists: [
      artist('drake', 'Drake', 85_200_000, {
        signalScore: 56,
        listenersDelta: -280_000,
        narrativeContribution: 44,
        narrativeDelta: -6,
        position: 'challenger',
      }),
      artist('kendrick-lamar', 'Kendrick Lamar', 52_800_000, {
        signalScore: 88,
        listenersDelta: 2_400_000,
        narrativeContribution: 56,
        narrativeDelta: 4,
        position: 'leader',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-drake-kendrick-1',
        kind: 'story',
        headline: 'J. Cole Admits Confusion Over Kendrick Lamar\'s Drake Diss, Hopes They Reunite',
        summary:
          'J. Cole expresses uncertainty about Kendrick\'s reasoning for dissing Drake while hoping for reconciliation.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/986120-j-cole-confusion-kendrick-lamar-drake-diss-hopes-they-reunite',
        publishedAt: '2026-03-28T14:00:00Z',
        freshnessHours: 192,
        typeLabel: 'Beef Report',
        tier: 1,
      },
      {
        id: 'hnhh-drake-kendrick-2',
        kind: 'story',
        headline: 'UMG Labels Drake As A Hypocrite In \'Not Like Us\' Appeal Response',
        summary:
          'Drake continues legal action against UMG over the Kendrick Lamar diss track release.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/986058-umg-label-drake-hypocrite-not-like-us-appeal-response',
        publishedAt: '2026-03-28T10:00:00Z',
        freshnessHours: 196,
        typeLabel: 'Legal Filing',
        tier: 1,
      },
    ],
  },

  /* ---- 7. 50 Cent vs Usher ---- */
  {
    id: 'hnhh-50cent-usher',
    slug: '50cent-vs-usher',
    classification: 'conflict',
    status: 'watch',
    confidence: 'medium',
    intensityScore: 54,
    freshnessHours: 264,
    freshnessLabel: 'Last week',
    latestSignalAt: '2026-03-25T12:00:00Z',
    whyNow:
      '50 Cent called out Usher for publicly defending Diddy and calling him a mentor. This pulls Usher into the broader Diddy narrative fallout — a proxy conflict with real cultural stakes.',
    momentumTakeaway:
      '50 Cent continues to use provocation as a narrative engine. Usher\'s association with Diddy creates defensive positioning that could affect his brand momentum.',
    leader: {
      artistId: '50-cent',
      artistName: '50 Cent',
      reason: 'Controlling the narrative by tying Usher to a controversial figure.',
    },
    marketCall: {
      stance: 'watch',
      label: 'Proxy conflict',
      focusedArtistId: '50-cent',
      reason: 'This is adjacent to the Diddy story. Watch whether Usher responds directly.',
    },
    support: {
      sharedStories: 1,
      narrativeEvents: 1,
      directSignals: 1,
      corroboratingSources: 1,
    },
    artists: [
      artist('50-cent', '50 Cent', 28_400_000, {
        signalScore: 68,
        listenersDelta: 220_000,
        narrativeContribution: 70,
        narrativeDelta: 8,
        position: 'leader',
      }),
      artist('usher', 'Usher', 28_400_000, {
        signalScore: 46,
        listenersDelta: -40_000,
        narrativeContribution: 30,
        narrativeDelta: -8,
        position: 'challenger',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-50-usher-1',
        kind: 'story',
        headline: '50 Cent Calls Out Usher For Coming To Diddy\'s Defense',
        summary:
          '50 Cent mocks Usher for publicly defending Diddy and calling him a mentor.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/985468-50-cent-trolls-usher-coming-diddy-defense',
        publishedAt: '2026-03-25T12:00:00Z',
        freshnessHours: 264,
        typeLabel: 'Beef Report',
        tier: 2,
      },
    ],
  },

  /* ---- 8. Cardi B vs Offset ---- */
  {
    id: 'hnhh-cardib-offset',
    slug: 'cardib-vs-offset',
    classification: 'narrative',
    status: 'watch',
    confidence: 'medium',
    intensityScore: 38,
    freshnessHours: 216,
    freshnessLabel: 'Last week',
    latestSignalAt: '2026-03-27T16:00:00Z',
    whyNow:
      'Cardi B visibly cringed after accidentally saying Offset\'s name onstage during her tour, creating a viral moment. The personal tension spills into public performance — narrative fuel even without direct conflict.',
    momentumTakeaway:
      'This is a simmering personal narrative, not an active beef. But viral moments like this keep both names in the conversation and can affect tour-driven listener metrics.',
    leader: {
      artistId: 'cardi-b',
      artistName: 'Cardi B',
      reason: 'Touring momentum and cultural visibility far exceed Offset\'s current trajectory.',
    },
    marketCall: {
      stance: 'watch',
      label: 'Personal narrative',
      focusedArtistId: null,
      reason: 'Not a roster-moving beef. But Cardi\'s tour cycle means any viral moment amplifies.',
    },
    support: {
      sharedStories: 1,
      narrativeEvents: 1,
      directSignals: 0,
      corroboratingSources: 1,
    },
    artists: [
      artist('cardi-b', 'Cardi B', 41_800_000, {
        signalScore: 76,
        listenersDelta: 900_000,
        narrativeContribution: 72,
        narrativeDelta: 6,
        position: 'leader',
      }),
      artist('offset', 'Offset', 18_200_000, {
        signalScore: 34,
        listenersDelta: -60_000,
        narrativeContribution: 28,
        narrativeDelta: -4,
        position: 'challenger',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-cardib-offset-1',
        kind: 'story',
        headline: 'Cardi B Visibly Cringes After Accidentally Saying Offset\'s Name Onstage',
        summary:
          'Cardi B seemingly throws shade at estranged husband Offset during her tour.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/985995-cardi-b-cringes-accidentally-saying-offset-name-onstage',
        publishedAt: '2026-03-27T16:00:00Z',
        freshnessHours: 216,
        typeLabel: 'Beef Report',
        tier: 3,
      },
    ],
  },

  /* ---- 9. Young Thug vs Charleston White ---- */
  {
    id: 'hnhh-youngthug-charlestonwhite',
    slug: 'youngthug-vs-charlestonwhite',
    classification: 'conflict',
    status: 'live',
    confidence: 'high',
    intensityScore: 74,
    freshnessHours: 168,
    freshnessLabel: 'This week',
    latestSignalAt: '2026-03-29T12:00:00Z',
    whyNow:
      'Charleston White claims to have paperwork proving Young Thug snitched, escalating after alleged threats at a Druski event. Ralo has also weighed in, warning Thug about potential legal consequences. This beef has legal, personal, and cultural dimensions.',
    momentumTakeaway:
      'Young Thug\'s post-trial narrative is volatile. Any legal controversy spikes attention — both positive and negative signal. Charleston White is not a traditional artist but his provocations generate coverage that affects Thug\'s signal.',
    leader: {
      artistId: 'young-thug',
      artistName: 'Young Thug',
      reason: 'Higher cultural stakes and audience attention despite being on the defensive.',
    },
    marketCall: {
      stance: 'watch',
      label: 'Legal volatility',
      focusedArtistId: 'young-thug',
      reason: 'Legal drama can cut both ways. High signal but risky — monitor for resolution.',
    },
    support: {
      sharedStories: 2,
      narrativeEvents: 3,
      directSignals: 2,
      corroboratingSources: 2,
    },
    artists: [
      artist('young-thug', 'Young Thug', 32_400_000, {
        signalScore: 72,
        listenersDelta: 480_000,
        narrativeContribution: 62,
        narrativeDelta: 10,
        position: 'leader',
      }),
      artist('charleston-white', 'Charleston White', 50_000, {
        signalScore: 44,
        listenersDelta: 12_000,
        narrativeContribution: 38,
        narrativeDelta: 16,
        position: 'challenger',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-thug-cw-1',
        kind: 'story',
        headline: 'Charleston White Claims To Have Paperwork Proving Young Thug Snitched',
        summary:
          'Charleston White escalates accusations against Young Thug following alleged threats at a Druski event.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/986193-charleston-white-claims-paperwork-proving-young-thug-snitched',
        publishedAt: '2026-03-29T12:00:00Z',
        freshnessHours: 168,
        typeLabel: 'Beef Report',
        tier: 2,
      },
      {
        id: 'hnhh-thug-cw-2',
        kind: 'signal',
        headline: 'Ralo Warns Young Thug About Jail For Allegedly Threatening Charleston White',
        summary:
          'Ralo warns Young Thug of legal consequences for alleged threats made at a Druski event.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/986203-ralo-warns-young-thug-jail-threatening-charleston-white',
        publishedAt: '2026-03-29T10:00:00Z',
        freshnessHours: 170,
        typeLabel: 'Corroborating Signal',
        tier: 3,
      },
    ],
  },

  /* ---- 10. Cam'ron vs Dame Dash ---- */
  {
    id: 'hnhh-camron-damedash',
    slug: 'camron-vs-damedash',
    classification: 'narrative',
    status: 'cooling',
    confidence: 'medium',
    intensityScore: 32,
    freshnessHours: 168,
    freshnessLabel: 'This week',
    latestSignalAt: '2026-03-29T14:00:00Z',
    whyNow:
      'Cam\'ron publicly stated he believes Dame Dash will never squash their beef, despite past reconciliation attempts. A legacy narrative that surfaces periodically — important for cultural context even if not roster-moving.',
    momentumTakeaway:
      'Low momentum impact. This is a cultural reference point more than a live conflict. Cam\'ron\'s media presence keeps it relevant but neither artist sees meaningful listener movement from this.',
    leader: {
      artistId: 'camron',
      artistName: "Cam'ron",
      reason: 'More active media presence and willingness to discuss the relationship publicly.',
    },
    marketCall: {
      stance: 'fade',
      label: 'Legacy only',
      focusedArtistId: null,
      reason: 'No momentum signal. Cultural interest only — don\'t factor into roster decisions.',
    },
    support: {
      sharedStories: 1,
      narrativeEvents: 1,
      directSignals: 0,
      corroboratingSources: 1,
    },
    artists: [
      artist('camron', "Cam'ron", 4_200_000, {
        signalScore: 38,
        listenersDelta: 15_000,
        narrativeContribution: 58,
        narrativeDelta: 4,
        position: 'leader',
      }),
      artist('dame-dash', 'Dame Dash', 100_000, {
        signalScore: 22,
        listenersDelta: 2_000,
        narrativeContribution: 42,
        narrativeDelta: 2,
        position: 'challenger',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-camron-dame-1',
        kind: 'story',
        headline: "Cam'ron Believes Dame Dash Will Never Squash Their Beef",
        summary:
          'Cam\'ron expresses pessimism about reconciliation despite previous attempts to resolve their longtime feud.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/986207-camron-believes-dame-dash-will-never-squash-beef',
        publishedAt: '2026-03-29T14:00:00Z',
        freshnessHours: 168,
        typeLabel: 'Beef Report',
        tier: 3,
      },
    ],
  },

  /* ---- 11. J. Cole vs JID ---- */
  {
    id: 'hnhh-jcole-jid',
    slug: 'jcole-vs-jid',
    classification: 'competition',
    status: 'watch',
    confidence: 'medium',
    intensityScore: 46,
    freshnessHours: 264,
    freshnessLabel: 'Last week',
    latestSignalAt: '2026-03-25T14:00:00Z',
    whyNow:
      'Joey Bada$$ publicly argued that J. Cole was afraid of competing with JID on "The Fall-Off." This is competitive narrative seeded by a third party — the kind of signal that can escalate if either artist responds.',
    momentumTakeaway:
      'JID\'s stock rises when peers acknowledge him as a competitive threat to J. Cole. Cole\'s silence keeps this at \'watch\' status. If Cole or JID address it directly, reclassify to \'live.\'',
    leader: {
      artistId: 'jid',
      artistName: 'JID',
      reason: 'Positioned as the rising threat; gains from the competitive framing.',
    },
    marketCall: {
      stance: 'add',
      label: 'JID upside',
      focusedArtistId: 'jid',
      reason: 'Competitive narrative with a legend elevates JID\'s profile. Low ownership, high signal.',
    },
    support: {
      sharedStories: 1,
      narrativeEvents: 1,
      directSignals: 0,
      corroboratingSources: 1,
    },
    artists: [
      artist('j-cole', 'J. Cole', 41_200_000, {
        signalScore: 52,
        listenersDelta: 120_000,
        narrativeContribution: 40,
        narrativeDelta: -2,
        position: 'challenger',
      }),
      artist('jid', 'JID', 8_400_000, {
        signalScore: 66,
        listenersDelta: 280_000,
        narrativeContribution: 60,
        narrativeDelta: 10,
        position: 'leader',
      }),
    ],
    evidence: [
      {
        id: 'hnhh-cole-jid-1',
        kind: 'story',
        headline: 'Joey Bada$$ Argues J. Cole Was Afraid Of Competing With JID On \'The Fall-Off\'',
        summary:
          'Joey Bada$$ suggests J. Cole avoided competition with JID on his album.',
        source: 'HotNewHipHop',
        url: 'https://www.hotnewhiphop.com/985383-joey-badass-j-cole-afraid-competing-jid-the-fall-off',
        publishedAt: '2026-03-25T14:00:00Z',
        freshnessHours: 264,
        typeLabel: 'Beef Report',
        tier: 2,
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Build a full RivalryIntelligenceResponse from the curated data    */
/* ------------------------------------------------------------------ */

export function buildHnhhRivalryResponse(): RivalryIntelligenceResponse {
  const rivalries = HNHH_RIVALRIES;
  const liveCount = rivalries.filter((r) => r.status === 'live').length;
  const watchCount = rivalries.filter((r) => r.status === 'watch').length;
  const coolingCount = rivalries.filter((r) => r.status === 'cooling').length;

  // Feature the highest-intensity live rivalries on the home page
  const homeFeatured = rivalries
    .filter((r) => r.status === 'live')
    .sort((a, b) => b.intensityScore - a.intensityScore)
    .slice(0, 3)
    .map((r) => r.id);

  return {
    generatedAt: NOW,
    source: 'HotNewHipHop Beef Feed',
    summary: {
      totalRivalries: rivalries.length,
      liveCount,
      watchCount,
      coolingCount,
      methodology:
        'Rivalries sourced from the HotNewHipHop beef feed — the most reliable, up-to-date tracker of active hip-hop beefs. Each pairing is confirmed by published reporting before appearing here. Signal scores, market calls, and momentum analysis are layered on top by the LabelHead narrative engine.',
    },
    homeFeaturedIds: homeFeatured,
    rivalries,
  };
}
