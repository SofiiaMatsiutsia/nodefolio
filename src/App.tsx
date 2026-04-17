'use client';

import { useMemo, useState, useEffect } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide } from 'd3-force';
import { motion, AnimatePresence } from 'motion/react';
import { ExternalLink, X, CheckCircle } from 'lucide-react';
import Confetti from 'react-confetti';
import { cn } from './lib/utils';

interface NodeData {
  id: string;
  title: string;
  text: string;
  tags: string[];
  link: string;
  image: string;
  category?: 'app' | 'challenge' | 'webinar';
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

interface LinkData {
  source: string | NodeData;
  target: string | NodeData;
}

type FilterType = 'all' | 'app' | 'challenge' | 'webinar';
type ZoomAnimationType =
  | 'easeOut'
  | 'linear'
  | 'easeInQuad'
  | 'easeOutQuad'
  | 'easeInOutQuad'
  | 'easeInCubic'
  | 'easeOutCubic'
  | 'easeInOutCubic'
  | 'easeInQuart'
  | 'easeOutQuart'
  | 'easeInOutQuart'
  | 'easeInQuint'
  | 'easeOutQuint'
  | 'easeInOutQuint';

const CANVAS_SIZE = 4000;
const CENTER = CANVAS_SIZE / 2;

const rawData = [
  {
    id: 'mars_weather',
    title: 'Mars Weather Intelligence Hub',
    text: 'A real-time data visualization experiment connecting NASA APIs with live weather telemetry from Mars. Built during a VCC event to demonstrate how to leverage open APIs for creative exploration. This project established the pattern of turning public data into immersive experiences.',
    tags: ['NASA API', 'Data Visualization', 'Educational', 'VCC Event'],
    link: 'https://ai.studio/apps/drive/1xjsAh0hYOKCCsypgaVjoGEOmk1KIppc6?fullscreenApplet=true',
    image: '/mars_weather.png',
    category: 'app',
    connections: ['housing_anywhere_ui', 'dilum_webinar']
  },
  {
    id: 'housing_anywhere_ui',
    title: 'HousingAnywhere Filter-Driven Card Interface',
    text: 'A usability exploration built during time at HousingAnywhere. Transforms the traditional filter panel into a live comparison tool: toggle filter criteria and watch cards dynamically update to show exact matching properties. Design insight: instead of hiding results, filters directly control card properties. Search for a pet-friendly place with a balcony? Toggle them on. Cards instantly show: 🏠 + 🅿️ + 🐶 | 🏠 – 🅿️ + 🐶 | 🏠 – 🅿️ – 🐶',
    tags: ['Interaction Design', 'Usability Testing', 'Data Visualization', 'Malleable Interfaces'],
    link: 'https://flash-swore-10571559.figma.site/',
    image: '/housing_anywhere_ui.png',
    category: 'app',
    connections: ['mars_weather', 'dilum_webinar']
  },
  {
    id: 'vcc_game_ideas',
    title: 'VCC Event Game Ideas Framework',
    text: 'A curated collection of game concepts designed for Vibe Coding events across Amsterdam, Edinburgh, and London. Includes foundational challenge templates with optional aesthetic vibes (Low Poly, Nordic Rune, Mayan). This framework became the template for all future VCC event design.',
    tags: ['Event Design', 'Community', 'Game Mechanics', 'VCC Event'],
    link: 'https://www.linkedin.com/posts/flien-groeneveld-30299715a_took-vibe-coding-to-the-pub-ended-up-on-activity-7449697932154589184-kows',
    image: '/vcc_game_ideas.png',
    category: 'challenge',
    connections: ['iieleven_challenges', 'lovantine_speed_dating', 'boston_hackathon', 'vibe_spin']
  },
  {
    id: 'hand_detection',
    title: 'Hand Detection & Gesture Tracking',
    text: 'Real-time hand landmark detection using your webcam. This application visualizes hand positions directly in the browser, powered by MediaPipe for precise pose and gesture capture. Created in Google AI Studio to \'summon\' the MediaPipe framework to detect and track eyes and palms. This was the foundational computer vision project that unlocked an entire pathway of gesture-based interaction research.',
    tags: ['Computer Vision', 'MediaPipe', 'Real-time Tracking', 'Foundation'],
    link: 'https://aistudio.google.com/apps/drive/1oPt1N_bQom-CFaIQHSNtZlapv3nsDeh-?fullscreenApplet=true',
    image: '/hand_detection.png',
    category: 'app',
    connections: ['fel_vision_tracker', 'fire_balls', 'boston_hackathon']
  },
  {
    id: 'flashcards',
    title: 'Japanese Anki Flashcards',
    text: 'A customizable flashcard app for Japanese language study (JLPT N4). Unlike traditional Anki, this tool lets you toggle pronunciation display, furigana, and word types to match your learning preferences. Personal learning tool that informed later scaffolding principles applied to VCC challenges.',
    tags: ['Personal Tool', 'Language Learning', 'JLPT N4', 'Spaced Repetition'],
    link: 'https://japanese-anki-flashcards-737134077283.us-west1.run.app/',
    image: '/flashcards.png',
    category: 'app',
    connections: ['japanese_grammar', 'dilum_webinar', 'hand_detection', 'vibe_spin']
  },
  {
    id: 'vibe_spin',
    title: 'Vibe Spin: Challenge Generator',
    text: 'A playful challenge generator built for VCC events. Participants spin to generate random coding challenges by combining dimensions: what you want to build (Organise, Encyclopedia, Colleagues, Futuristic, etc.), who it\'s for, and what style to adopt. This tool democratized event challenge creation and became a reusable framework.',
    tags: ['Event Tool', 'Gamification', 'Community', 'VCC Event'],
    link: 'https://vibe-coding-spinner.onrender.com/',
    image: '/vibe_spin.png',
    category: 'app',
    connections: ['vcc_game_ideas', 'iieleven_challenges', 'lovantine_speed_dating', 'boston_hackathon']
  },
  {
    id: 'fel_vision_tracker',
    title: 'FEL Vision Tracker: Psychedelic Hand Gesture Control',
    text: 'An immersive gesture-controlled visualization tool using real-time hand tracking. Right-hand pinch zooms and rotates the pattern; left-hand pinch adjusts complexity. The controls are super intuitive and position of hand also changes direction. Powered by MediaPipe for hand tracking and psychedelic GLSL shader effects based on an open-source GLSL shader effect by gleurop on Shadertoy. This project synthesized computer vision with aesthetic/emotional design—proving gesture could become a language of creative expression.',
    tags: ['Computer Vision', 'Real-time Interaction', 'Shader Art', 'Psychedelic'],
    link: 'https://aistudio.google.com/apps/85f693b1-16a3-4a9a-9277-75c3d121cf2e?fullscreenApplet=true&showPreview=true&showAssistant=true',
    image: '/fel_vision_tracker.png',
    category: 'app',
    connections: ['hand_detection', 'fire_balls', 'vibe_spin']
  },
  {
    id: 'anime_detector',
    title: 'Anime Character Detector',
    text: 'Experimented with Gemini Live API to build a real-time vision system that guesses your favorite anime characters from webcam input and responds to voice commands—demonstrating multimodal AI in action. This was a pivotal bridge project: first time vision + voice + personality integrated into a single interactive system.',
    tags: ['Computer Vision', 'Voice AI', 'Multimodal', 'Gemini Live API'],
    link: 'https://www.linkedin.com/posts/smatsiutsia_watch-me-challenge-the-gemini-live-api-to-activity-7417169482386817024-Gz56',
    image: '/anime_detector.png',
    category: 'app',
    connections: ['fire_balls', 'hand_detection', 'vibe_spin']
  },
  {
    id: 'devil_voice_agent',
    title: 'The Devil Voice Agent: Exploring AI Personality Shadow',
    text: 'Built a witty, attitude-filled AI companion powered by ElevenLabs that \'genuinely hates you.\' This Tamagotchi-inspired experiment explored a provocative question: Why are all GenAI agents so eager to please? What happens when we explore the shadow side of AI personality? Agent Tools let you wire up voice agents to real actions and app state changes. The agent has distinct personality states: Starving Mode (demands snacks aggressively), Bored Mode (shouts "ENTERTAIN ME"), Condescending Mode (judges questions mercilessly). This project became the pivot point for all downstream work—reshaping how personality design and event challenges are conceived.',
    tags: ['Voice AI', 'Personality Design', 'Jungian Psychology', 'Agent Design', 'Pivotal Project'],
    link: 'https://lovable.dev/projects/05b750dc-81ea-4bf3-bd29-2f49b4f5fab8',
    image: '/devil_voice_agent.png',
    category: 'app',
    connections: ['iieleven_challenges', 'lovantine_speed_dating']
  },
  {
    id: 'fire_balls',
    title: 'Vibe Coded Fire Balls at v0 by Vercel Hackathon',
    text: 'An immersive AR experiment combining Three.js, MediaPipe, and Gemini capabilities to create dynamic fire ball visualizations. Played with Three.js and MediaPipe, and exploring Gemini\'s capabilities for connecting these frameworks. Immersive AR is absolutely fascinating. Originally developed in Google AI Studio because it was Vercel hackathon and supposed to show it on v0, but it didn\'t work properly, so vibecoded it firstly in Google AI studio, and then import to v0 through GitHub.',
    tags: ['AR/3D', 'Computer Vision', 'Hackathon', 'Synthesis', 'MediaPipe', 'Three.js'],
    link: 'https://www.linkedin.com/posts/smatsiutsia_working-on-vibe-coded-fire-balls-the-at-v0-activity-7426600561866674176-kvSb',
    image: '/fire_balls.png',
    category: 'app',
    connections: ['hand_detection', 'fel_vision_tracker', 'anime_detector', 'dilum_webinar']
  },
  {
    id: 'japanese_grammar',
    title: 'Claude Code: Japanese Grammar Analyzer Mobile App',
    text: 'A mobile app built with Claude Code that breaks down Japanese sentences into color-coded grammar chunks, catches and fixes grammar mistakes, and maintains searchable history of your analyses. You type any Japanese sentence and it breaks it down into grammar chunks. It also catches and fixes grammar mistakes in your input. Analyses save to history so you can come back to them later.',
    tags: ['Claude Code', 'Language Learning', 'Personal Tool', 'NLP', 'JLPT N4'],
    link: 'https://www.linkedin.com/posts/smatsiutsia_so-i-finally-opened-claude-code-last-night-activity-7440760879563857920-CcU8/',
    image: '/japanese_grammar.png',
    category: 'app',
    connections: ['flashcards', 'dilum_webinar', 'hand_detection', 'vibe_spin']
  },
  {
    id: 'iieleven_challenges',
    title: 'Eleven Challenges: ElevenLabs + Lovable Event',
    text: 'A curated challenge set for the Lovantine Day event celebrating ElevenLabs and Lovable partnerships. Six challenges spanning voice agents, music generation, video creation, and interactive applications—each designed for multi-skill accessibility. Featured challenges: HOUSEHOLD VOICE, MOVIE TRAILER, INVISIBLE APP/GAME, CHARTS HIT, INTERACTIVE APP, INSTRUMENT. This event directly synthesized learnings from Devil Voice Agent into community-facing challenges.',
    tags: ['Event Design', 'Community Challenge', 'Partner Event', 'Multi-skill'],
    link: 'https://www.linkedin.com/feed/update/urn:li:activity:7448397872766574592',
    image: '/iieleven_challenges.png',
    category: 'challenge',
    connections: ['devil_voice_agent', 'vibe_spin', 'lovantine_speed_dating']
  },
  {
    id: 'lovantine_speed_dating',
    title: 'Lovantine Challenges: Speed Dating with Vibecoding',
    text: 'A Valentine\'s-themed event featuring \'speed dating\' between designers and developers using vibecoding as the matchmaking mechanism. Creative pairing resulted in 2-3 couples continuing collaboration.',
    tags: ['Event Design', 'Community Building', 'Matchmaking', 'Social Innovation'],
    link: 'https://www.linkedin.com/feed/update/urn:li:activity:7430624507914231810',
    image: '/lovantine_speed_dating.png',
    category: 'challenge',
    connections: ['devil_voice_agent', 'iieleven_challenges']
  },
  {
    id: 'boston_hackathon',
    title: 'Boston Hackathon Challenge Set',
    text: 'Special challenge set designed for a hackathon featuring participants from MIT and Harvard.',
    tags: ['Hackathon', 'Community Challenge', 'Educational', 'Multi-skill Scaffolding'],
    link: 'https://www.linkedin.com/feed/update/urn:li:activity:7438237978432376833',
    image: '/boston_hackathon.png',
    category: 'challenge',
    connections: ['hand_detection', 'vibe_spin']
  },
  {
    id: 'dilum_webinar',
    title: 'Art, Vibes, and Robots Webinar with Dilum Sanjaya',
    text: 'A live webinar featuring Dilum Sanjaya, a Senior Software Engineer whose 3D vibe-coded dancing robots have racked up millions of views on Twitter. Dilum explored the full pipeline from AI image generation to browser-based 3D character animation, pulling back the curtain on how technical innovation meets creative vision.',
    tags: ['Webinar', '3D Animation', 'AI Integration', 'Community Spotlight'],
    link: 'https://www.youtube.com/watch?si=pOg887ImVkECwI6z&v=Amef2nkVccI&feature=youtu.be',
    image: '/dilum_webinar.png',
    category: 'webinar',
    connections: ['fire_balls', 'hand_detection', 'vibe_spin']
  }
];

const generateData = () => {
  const nodes: NodeData[] = rawData.map((data) => ({
    id: data.id,
    title: data.title,
    text: data.text,
    tags: data.tags,
    link: data.link,
    image: data.image,
    category: data.category as any,
    x: CENTER + (Math.random() - 0.5) * 1000,
    y: CENTER + (Math.random() - 0.5) * 1000,
  }));

  const links: LinkData[] = [];
  const linkSet = new Set<string>();

  rawData.forEach(data => {
    data.connections.forEach(targetId => {
      // Ensure we don't add duplicate links
      const linkId1 = `${data.id}-${targetId}`;
      const linkId2 = `${targetId}-${data.id}`;
      if (!linkSet.has(linkId1) && !linkSet.has(linkId2)) {
        // Check if target exists
        if (nodes.find(n => n.id === targetId)) {
          links.push({ source: data.id, target: targetId });
          linkSet.add(linkId1);
        }
      }
    });
  });

  return { nodes, links };
};

const GalleryCanvas = ({ 
  nodes, 
  links, 
  selectedNode, 
  onSelectNode, 
  zoomToElement,
  resetTransform,
  canvasSize,
  activeFilter,
  openedNodes
}: { 
  nodes: NodeData[]; 
  links: LinkData[]; 
  selectedNode: NodeData | null;
  onSelectNode: (node: NodeData | null) => void;
  zoomToElement: (
    node: string | HTMLElement,
    scale?: number,
    animationTime?: number,
    animationType?: ZoomAnimationType,
    offsetX?: number,
    offsetY?: number
  ) => void;
  resetTransform: (animationTime?: number, animationType?: ZoomAnimationType) => void;
  canvasSize: { width: number, height: number };
  activeFilter: FilterType;
  openedNodes: Set<string>;
}) => {

  const handleNodeClick = (node: NodeData, e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectNode(node);
    // Zoom to the element, scale 1.0, 500ms duration
    zoomToElement(node.id, 1.0, 500, "easeOut");
  };

  const handleCanvasClick = () => {
    if (selectedNode) {
      onSelectNode(null);
      // Reset to initial scale
      resetTransform(500, "easeOut");
    }
  };

  return (
    <div 
      className={cn(
        "relative bg-[#000000] overflow-hidden",
        selectedNode ? "cursor-default" : "cursor-grab active:cursor-grabbing"
      )}
      style={{ width: canvasSize.width, height: canvasSize.height }}
      onClick={handleCanvasClick}
    >
      {/* Edges */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        {links.map((link, i) => {
          const source = link.source as NodeData;
          const target = link.target as NodeData;
          
          let strokeColor = "rgba(255,255,255,0.7)";
          let strokeWidth = 1;

          if (activeFilter !== 'all') {
            if (source.category === activeFilter || target.category === activeFilter) {
              if (activeFilter === 'app') strokeColor = "rgba(255, 50, 50, 0.8)";
              else if (activeFilter === 'challenge') strokeColor = "rgba(50, 255, 50, 0.8)";
              else if (activeFilter === 'webinar') strokeColor = "rgba(50, 150, 255, 0.8)";
              strokeWidth = 2;
            } else {
              strokeColor = "rgba(255,255,255,0.02)";
            }
          }

          return (
            <line
              key={i}
              x1={source.x}
              y1={source.y}
              x2={target.x}
              y2={target.y}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              className="transition-all duration-500"
            />
          );
        })}
      </svg>

      {/* Backdrop Overlay */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-[5px] z-30 pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Nodes */}
      {nodes.map((node) => {
        const isSelected = selectedNode?.id === node.id;
        const isDimmed = selectedNode && !isSelected;
        const isOpened = openedNodes.has(node.id);

        return (
          <div
            key={node.id}
            id={node.id}
            className={cn(
              "absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center",
              isSelected ? "z-50 max-h-[calc(100vh-56px)] overflow-y-auto custom-scrollbar pointer-events-auto" : "z-10 hover:z-40"
            )}
            style={{ left: node.x, top: node.y }}
            onClick={(e) => handleNodeClick(node, e)}
            onWheel={(e) => isSelected && e.stopPropagation()}
          >
            <div className={cn(
              "relative transition-all duration-500 ease-out shrink-0 flex justify-center",
              isSelected ? "w-[100vw] sm:w-[500px] h-auto shadow-[0_0_50px_rgba(0,0,0,1)]" : "w-[138px]",
              isDimmed ? "opacity-40" : "opacity-100",
              !isSelected && "hover:scale-110 cursor-pointer"
            )}>
              <img 
                src={node.image} 
                alt={node.title}
                className={cn(
                  "pointer-events-none transition-all duration-500 ease-out object-contain bg-gray-900",
                  isSelected ? "w-full h-auto min-h-[200px]" : "w-full h-auto min-h-[80px] rounded-sm",
                  !isSelected && isOpened && "grayscale"
                )}
                referrerPolicy="no-referrer"
              />
              {!isSelected && isOpened && (
                <div className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                </div>
              )}
              {isSelected && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCanvasClick();
                  }}
                  className="absolute top-4 right-4 z-[60] p-2 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Details Overlay */}
            <AnimatePresence>
              {isSelected && (
                <motion.div 
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
                  className="w-[90vw] sm:w-full sm:max-w-[500px] text-left cursor-default shrink-0 overflow-hidden"
                  onClick={(e) => e.stopPropagation()} 
                >
                  <a 
                    href={node.link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="block hover:opacity-80 transition-opacity"
                  >
                    <h2 className="text-[24px] font-light text-blue-400 mb-2 tracking-[-0.02em] uppercase">
                      {node.title}
                    </h2>
                  </a>
                  <p className="text-[#888888] text-[14px] leading-[1.6] mb-4">
                    {node.text}
                  </p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {node.tags.map(tag => (
                      <span key={tag} className="text-[11px] uppercase tracking-[0.05em] text-[#888888] border border-[#333] px-[10px] py-[4px]">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <a 
                    href={node.link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[12px] underline text-white cursor-pointer mb-4"
                  >
                    VIEW PROJECT →
                  </a>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};

export default function App() {
  const [selectedNode, setSelectedNode] = useState<NodeData | null>(null);
  const [openedNodes, setOpenedNodes] = useState<Set<string>>(new Set());
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');

  const { nodes, links, canvasSize } = useMemo(() => {
    const data = generateData();
    
    const simulation = forceSimulation(data.nodes)
      .force('link', forceLink(data.links).id((d: any) => d.id).distance(450))
      .force('charge', forceManyBody().strength(-2500))
      .force('center', forceCenter(CENTER, CENTER))
      .force('collide', forceCollide().radius(250))
      .stop();

    // Run simulation synchronously to get final positions
    for (let i = 0; i < 200; i++) {
      simulation.tick();
    }

    // Calculate bounding box to trim empty space
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    data.nodes.forEach(n => {
      if (n.x! < minX) minX = n.x!;
      if (n.y! < minY) minY = n.y!;
      if (n.x! > maxX) maxX = n.x!;
      if (n.y! > maxY) maxY = n.y!;
    });

    // Add padding so nodes aren't flush against the edge
    const padding = 400;
    minX -= padding;
    minY -= padding;
    maxX += padding;
    maxY += padding;

    const width = maxX - minX;
    const height = maxY - minY;

    // Shift nodes to be relative to the new bounding box
    data.nodes.forEach(n => {
      n.x = n.x! - minX;
      n.y = n.y! - minY;
    });

    return { 
      nodes: data.nodes, 
      links: data.links, 
      canvasSize: { width, height } 
    };
  }, []);

  const [showCompletion, setShowCompletion] = useState(false);
  const [hasShownCompletion, setHasShownCompletion] = useState(false);

  useEffect(() => {
    if (nodes.length > 0 && openedNodes.size === nodes.length && !hasShownCompletion) {
      setShowCompletion(true);
      setHasShownCompletion(true);
    }
  }, [openedNodes.size, nodes.length, hasShownCompletion]);

  return (
    <div 
      className="w-screen h-screen bg-[#000000] overflow-hidden"
      style={{ fontFamily: "'Hanken Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
    >
      <TransformWrapper
        initialScale={0.3}
        minScale={0.5}
        maxScale={2}
        centerOnInit={true}
        limitToBounds={true}
        wheel={{ step: 0.05, disabled: !!selectedNode }}
        panning={{ disabled: !!selectedNode }}
        pinch={{ disabled: !!selectedNode }}
        doubleClick={{ disabled: !!selectedNode }}
        velocityAnimation={{
          disabled: false,
          animationTime: 800,
          animationType: "easeOut",
          inertia: 1.5
        }}
      >
        {({ zoomToElement, resetTransform }) => (
          <TransformComponent wrapperStyle={{ width: '100vw', height: '100vh' }}>
            <GalleryCanvas 
              nodes={nodes} 
              links={links} 
              selectedNode={selectedNode} 
              onSelectNode={(node) => {
                setSelectedNode(node);
                if (node) {
                  setOpenedNodes(prev => new Set(prev).add(node.id));
                }
              }}
              zoomToElement={zoomToElement}
              resetTransform={resetTransform}
              canvasSize={canvasSize}
              activeFilter={activeFilter}
              openedNodes={openedNodes}
            />
          </TransformComponent>
        )}
      </TransformWrapper>
      
      {/* Filters */}
      <AnimatePresence>
        {!selectedNode && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="fixed top-6 md:top-10 left-1/2 -translate-x-1/2 z-50 flex flex-wrap justify-center items-center gap-2 md:gap-4 w-full px-4 pointer-events-auto"
          >
            <button 
              onClick={() => setActiveFilter('all')}
              className={cn(
                "text-[10px] md:text-[11px] uppercase tracking-[0.1em] px-[6px] py-[4px] rounded-[1px] border transition-colors cursor-pointer",
                activeFilter === 'all' ? "bg-white text-black border-white" : "bg-black/50 text-[#888] border-[#333] hover:text-white"
              )}
            >
              All ({nodes.length})
            </button>
            <button 
              onClick={() => setActiveFilter(activeFilter === 'app' ? 'all' : 'app')}
              className={cn(
                "text-[10px] md:text-[11px] uppercase tracking-[0.1em] px-[6px] py-[4px] rounded-[1px] border transition-colors cursor-pointer",
                activeFilter === 'app' ? "bg-red-500/20 text-red-500 border-red-500" : "bg-black/50 text-[#888] border-[#333] hover:text-white"
              )}
            >
              App ({nodes.filter(n => n.category === 'app').length})
            </button>
            <button 
              onClick={() => setActiveFilter(activeFilter === 'challenge' ? 'all' : 'challenge')}
              className={cn(
                "text-[10px] md:text-[11px] uppercase tracking-[0.1em] px-[6px] py-[4px] rounded-[1px] border transition-colors cursor-pointer",
                activeFilter === 'challenge' ? "bg-green-500/20 text-green-500 border-green-500" : "bg-black/50 text-[#888] border-[#333] hover:text-white"
              )}
            >
              Challenge ({nodes.filter(n => n.category === 'challenge').length})
            </button>
            <button 
              onClick={() => setActiveFilter(activeFilter === 'webinar' ? 'all' : 'webinar')}
              className={cn(
                "text-[10px] md:text-[11px] uppercase tracking-[0.1em] px-[6px] py-[4px] rounded-[1px] border transition-colors cursor-pointer",
                activeFilter === 'webinar' ? "bg-blue-500/20 text-blue-500 border-blue-500" : "bg-black/50 text-[#888] border-[#333] hover:text-white"
              )}
            >
              Webinar ({nodes.filter(n => n.category === 'webinar').length})
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation Hint */}
      <AnimatePresence>
        {!selectedNode && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-10 right-10 z-50 pointer-events-none text-[10px] uppercase tracking-[0.1em] text-[#888888]"
          >
            Opened {openedNodes.size}/{nodes.length} Projects
          </motion.div>
        )}
      </AnimatePresence>

      {/* Completion Overlay */}
      <AnimatePresence>
        {showCompletion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <Confetti
              width={typeof window !== 'undefined' ? window.innerWidth : 1920}
              height={typeof window !== 'undefined' ? window.innerHeight : 1080}
              recycle={false}
              numberOfPieces={800}
              gravity={0.15}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-[#111] border border-[#333] p-8 rounded-xl max-w-md text-center shadow-2xl relative z-10"
            >
              <h2 className="text-2xl font-light text-white mb-4">Congratulations!</h2>
              <p className="text-[#aaa] leading-relaxed mb-8">
                Congratulations, you've checked all my projects! Are you sure you're not hyper obsessed with my ideas?
              </p>
              <button
                onClick={() => setShowCompletion(false)}
                className="px-8 py-3 bg-white text-black rounded-full hover:bg-gray-200 transition-colors font-medium"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
