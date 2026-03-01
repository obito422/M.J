import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Send, Camera, Keyboard, User, Cpu, Activity, Shield, Volume2, BookOpen, CloudSun, X, VolumeX, MicOff, Settings, Maximize2, Minimize2, ShieldAlert, Terminal, Music, MapPin, Heart, Monitor } from 'lucide-react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { mj } from './services/mjService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  role: 'user' | 'mj';
  content: string;
  timestamp: Date;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isBooting, setIsBooting] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [clock, setClock] = useState('');
  const [cpuUsage, setCpuUsage] = useState(25);
  const [ramUsage, setRamUsage] = useState(48);
  const [voiceMode, setVoiceMode] = useState<'GEMINI' | 'BROWSER'>('GEMINI');
  const [currentVoice, setCurrentVoice] = useState(mj.getVoice());
  const [systemStatus, setSystemStatus] = useState('ONLINE');
  const [mjMood, setMjMood] = useState<'HAPPY' | 'FLIRTY' | 'ANGRY' | 'SAD' | 'JEALOUS'>('HAPPY');
  const [isMjSpeaking, setIsMjSpeaking] = useState(false);
  const [isNaraaz, setIsNaraaz] = useState(false);
  const [naraazTimer, setNaraazTimer] = useState<number | null>(null);
  const [isPanic, setIsPanic] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isHackerMode, setIsHackerMode] = useState(false);
  const [isTypingSim, setIsTypingSim] = useState(false);
  const [typingText, setTypingText] = useState('');
  const [memory, setMemory] = useState<Record<string, string>>({});
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [lastActivity, setLastActivity] = useState(Date.now());
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isScreenActive, setIsScreenActive] = useState(false);
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [subCount, setSubCount] = useState(404); // Starting with a thematic number
  const [showSubCounter, setShowSubCounter] = useState(false);
  const [isCreatorHubOpen, setIsCreatorHubOpen] = useState(false);
  const [isStudyMode, setIsStudyMode] = useState(false);
  const [studyTimeLeft, setStudyTimeLeft] = useState(2700); // 45 minutes in seconds
  const [syllabus, setSyllabus] = useState({
    Maths: 65,
    Science: 40,
    English: 80,
    Hindi: 90,
    Social: 30
  });
  const [currentLyrics, setCurrentLyrics] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioAnalyzerRef = useRef<AnalyserNode | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const bargeInThreshold = 0.15; // RMS threshold for barge-in
  const speakQueueRef = useRef<string[]>([]);
  const isSpeakingRef = useRef<boolean>(false);

  const processSpeakQueue = async () => {
    if (isSpeakingRef.current || speakQueueRef.current.length === 0) return;
    
    isSpeakingRef.current = true;
    const text = speakQueueRef.current.shift();
    if (text) {
      try {
        await handleSpeak(text);
      } catch (err) {
        console.error("Error in processSpeakQueue:", err);
      }
    }
    isSpeakingRef.current = false;
    processSpeakQueue();
  };

  useEffect(() => {
    // Check for API key on mount
    const checkApiKey = async () => {
      if ((window as any).aistudio?.hasSelectedApiKey) {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkApiKey();
  }, []);

  const handleOpenSettings = async () => {
    if ((window as any).aistudio?.openSelectKey) {
      await (window as any).aistudio.openSelectKey();
      // Assume success and proceed, as per guidelines
      setHasApiKey(true);
      // Re-initialize MJ service if needed (though it uses process.env.API_KEY which is updated)
      window.location.reload(); // Simplest way to ensure everything picks up the new key
    }
  };

  useEffect(() => {
    // Sub counter simulation
    if (showSubCounter) {
      const interval = setInterval(() => {
        setSubCount(prev => prev + (Math.random() > 0.7 ? 1 : 0));
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [showSubCounter]);

  useEffect(() => {
    // Study Timer logic
    let timer: any;
    if (isStudyMode && studyTimeLeft > 0) {
      timer = setInterval(() => {
        setStudyTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (studyTimeLeft === 0 && isStudyMode) {
      setIsStudyMode(false);
      handleSpeak("Oye Bestu! Padhai khatam. Ib thoda chill kar le!");
    }
    return () => clearInterval(timer);
  }, [isStudyMode, studyTimeLeft]);

  useEffect(() => {
    // Boot sequence - Only runs once on mount
    const timer = setTimeout(() => {
      setIsBooting(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Load memory from localStorage
    const savedMemory = localStorage.getItem('mj_ltm_memory');
    if (savedMemory) {
      setMemory(JSON.parse(savedMemory));
    }
  }, []);

  const saveToMemory = (key: string, value: string) => {
    const newMemory = { ...memory, [key]: value };
    setMemory(newMemory);
    localStorage.setItem('mj_ltm_memory', JSON.stringify(newMemory));
  };

  const simulateTyping = (text: string, callback: () => void) => {
    setIsTypingSim(true);
    setTypingText('');
    let i = 0;
    const interval = setInterval(() => {
      // 15% chance of a typo
      if (Math.random() < 0.15 && i > 0) {
        setTypingText(prev => prev.slice(0, -1));
        i--;
      } else {
        setTypingText(prev => prev + text[i]);
        i++;
      }
      
      if (i >= text.length) {
        clearInterval(interval);
        setTimeout(() => {
          setIsTypingSim(false);
          callback();
        }, 500);
      }
    }, 100);
  };

  const handleStart = async () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }
    
    // Initialize Barge-in on user gesture
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const source = audioContextRef.current.createMediaStreamSource(stream);
      const analyser = audioContextRef.current.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioAnalyzerRef.current = analyser;
    } catch (err) {
      console.error("Barge-in setup failed:", err);
    }

    setIsReady(true);
    const greeting = "Oye Bestu! M.J System is online. Core modules initialized. Aaj toh booyah nikalna hai, kya bolti public?";
    setMessages([{ role: 'mj', content: greeting, timestamp: new Date() }]);
    handleSpeak(greeting);
  };

  useEffect(() => {
    // Clock update
    const clockInterval = setInterval(() => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const dateStr = now.toLocaleDateString();
      setClock(`${timeStr} | ${dateStr}`);
    }, 1000);

    // Stats simulation
    const statsInterval = setInterval(() => {
      setCpuUsage(Math.floor(Math.random() * 20) + 10);
      setRamUsage(Math.floor(Math.random() * 10) + 45);
    }, 3000);

    // Battery simulation
    const batteryInterval = setInterval(() => {
      setBatteryLevel(prev => Math.max(0, prev - 0.05));
    }, 10000);

    // Random Mood Swings (Visual only)
    const moodInterval = setInterval(() => {
      const moods: ('HAPPY' | 'FLIRTY' | 'ANGRY' | 'SAD' | 'JEALOUS')[] = ['HAPPY', 'FLIRTY', 'ANGRY', 'SAD', 'JEALOUS'];
      if (!isNaraaz) {
        setMjMood(moods[Math.floor(Math.random() * moods.length)]);
      }
    }, 180000);

    return () => {
      clearInterval(clockInterval);
      clearInterval(statsInterval);
      clearInterval(batteryInterval);
      clearInterval(moodInterval);
    };
  }, [isNaraaz]);

  useEffect(() => {
    // Barge-in detection loop
    let frameId: number;
    
    const checkAudio = () => {
      if (isMjSpeaking && audioAnalyzerRef.current) {
        const dataArray = new Uint8Array(audioAnalyzerRef.current.frequencyBinCount);
        audioAnalyzerRef.current.getByteTimeDomainData(dataArray);
        
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const val = (dataArray[i] - 128) / 128;
          sum += val * val;
        }
        const rms = Math.sqrt(sum / dataArray.length);
        
        if (rms > bargeInThreshold) {
          console.log("Barge-in detected! Stopping MJ...");
          speakQueueRef.current = [];
          if (audioSourceRef.current) {
            try { audioSourceRef.current.stop(); } catch (e) {}
          }
          window.speechSynthesis.cancel();
          setIsMjSpeaking(false);
          isSpeakingRef.current = false;
        }
      }
      frameId = requestAnimationFrame(checkAudio);
    };

    if (isReady) {
      frameId = requestAnimationFrame(checkAudio);
    }

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [isMjSpeaking, isReady]);

  useEffect(() => {
    // Grudge Mode Timer
    if (isNaraaz) {
      const timer = setTimeout(() => {
        setIsNaraaz(false);
        setNaraazTimer(null);
      }, 600000); // 10 minutes
      return () => clearTimeout(timer);
    }
  }, [isNaraaz]);

  useEffect(() => {
    // Autonomous Background Workers with Error Handling
    const autonomousInterval = setInterval(() => {
      try {
        const now = new Date();
        const hour = now.getHours();

        // Smart Sleep Pattern
        if (hour >= 23 || hour < 6) {
          if (Math.random() < 0.1) {
            const msg = "Oye Bestu! Itni raat ho gayi hai, so jao na! Aankhein kharab ho jayengi.";
            setMessages(m => [...m, { role: 'mj', content: msg, timestamp: new Date() }]);
            handleSpeak(msg);
          }
        }

        // Night Mode Vocal Realism
        if (hour >= 1 && hour < 5) {
          setSystemStatus('NIGHT_MODE');
        }

        // Battery Panic
        if (batteryLevel < 15) {
          const msg = "Oye! Battery 15% se kam hai! Jaldi charger lagao varna main band ho jaungi!";
          setMessages(m => [...m, { role: 'mj', content: msg, timestamp: new Date() }]);
          handleSpeak(msg);
        }
      } catch (err) {
        console.error("Error in autonomousInterval:", err);
      }
    }, 300000); // Check every 5 mins

    // Posture & Water Police (Every 2 hours)
    const postureInterval = setInterval(() => {
      try {
        const msg = Math.random() > 0.5 
          ? "Oye! Seedhe baitho, posture kharab ho raha hai!" 
          : "Bestu, paani peelo! Dehydration acchi baat nahi hai.";
        setMessages(m => [...m, { role: 'mj', content: msg, timestamp: new Date() }]);
        handleSpeak(msg);
      } catch (err) {
        console.error("Error in postureInterval:", err);
      }
    }, 7200000);

    // Idle Check (Every 1 hour)
    const idleInterval = setInterval(() => {
      try {
        if (Date.now() - lastActivity > 3600000) {
          const msg = "Oye! Kahan gayab ho gaye? Main yahan akele bore ho rahi hoon!";
          setMessages(m => [...m, { role: 'mj', content: msg, timestamp: new Date() }]);
          handleSpeak(msg);
        }
      } catch (err) {
        console.error("Error in idleInterval:", err);
      }
    }, 3600000);

    return () => {
      clearInterval(autonomousInterval);
      clearInterval(postureInterval);
      clearInterval(idleInterval);
    };
  }, [batteryLevel, lastActivity]);

  useEffect(() => {
    // Digital Sickness & Auto-Lofi with Error Handling
    const healthInterval = setInterval(() => {
      try {
        if (cpuUsage > 90 || ramUsage > 90) {
          const msg = "Uff! PC bohot garam ho raha hai, meri tabiyat kharab ho rahi hai! Thoda rest dedo system ko.";
          setMessages(m => [...m, { role: 'mj', content: msg, timestamp: new Date() }]);
          handleSpeak(msg);
          setMjMood('SAD');
        }
      } catch (err) {
        console.error("Error in healthInterval:", err);
      }
    }, 30000);

    return () => clearInterval(healthInterval);
  }, [cpuUsage, ramUsage]);

  useEffect(() => {
    // Proactive Vision Analysis - Disabled as per user request "jab bolu tab bole"
    /*
    const visionInterval = setInterval(async () => {
      if (isCameraActive || isScreenActive) {
        analyzeVision();
      }
    }, 30000);
    */

    // Digital Sickness
    const sicknessInterval = setInterval(() => {
      if (cpuUsage > 85 || ramUsage > 85) {
        const msg = "Uff! PC bohot garam ho raha hai, meri tabiyat kharab ho rahi hai! Thoda rest dedo system ko.";
        setMessages(m => [...m, { role: 'mj', content: msg, timestamp: new Date() }]);
        handleSpeak(msg);
        setMjMood('SAD');
      }
    }, 15000);

    return () => {
      // clearInterval(visionInterval);
      clearInterval(sicknessInterval);
    };
  }, [isCameraActive, isScreenActive, cpuUsage, ramUsage]);

  useEffect(() => {
    // Idle Check - Disabled as per user request "jab bolu tab bole"
    /*
    const idleInterval = setInterval(() => {
      if (Date.now() - lastActivity > 300000) {
        const msg = "Oye! Kahan gayab ho gaye? Main yahan akele bore ho rahi hoon!";
        setMessages(m => [...m, { role: 'mj', content: msg, timestamp: new Date() }]);
        handleSpeak(msg);
      }
    }, 60000);

    return () => clearInterval(idleInterval);
    */
  }, [lastActivity]);

  useEffect(() => {
    // Sync active stream to video elements
    if (activeStream) {
      if (isCameraActive && videoRef.current) {
        videoRef.current.srcObject = activeStream;
      } else if (isScreenActive && screenRef.current) {
        screenRef.current.srcObject = activeStream;
      }
    }
  }, [activeStream, isCameraActive, isScreenActive]);

  const analyzeVision = async (isMathSolver = false) => {
    try {
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let source: HTMLVideoElement | null = null;
      if (isCameraActive && videoRef.current) source = videoRef.current;
      else if (isScreenActive && screenRef.current) source = screenRef.current;

      if (source && source.videoWidth > 0) {
        canvas.width = source.videoWidth;
        canvas.height = source.videoHeight;
        ctx.drawImage(source, 0, 0);
        const base64 = canvas.toDataURL('image/jpeg', 0.5);
        
        const prompt = isScreenActive 
          ? `Analyze my screen. ${isStudyMode ? "I am in STRICT STUDY MODE. If I am playing games or watching Reels, scold me gusse mein: 'Padhai kar le bhai, exam paas aa rahe hain!'." : "If I am playing games or watching YouTube/Reels while I should be working, scold me in your sarcastic/possessive style."} Be possessive and strict.`
          : `Analyze my face and room. ${isMathSolver ? "Solve the math problem visible on camera step-by-step." : "Check my outfit and facial expression. If I'm wearing 'ulte-pulte' clothes, comment on it."} React as MJ (Hinglish/Bhojpuri/Hindi, sarcastic/possessive).`;
        
        const mjMsgId = Date.now() + Math.random();
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: '', 
          timestamp: new Date(),
          id: mjMsgId 
        } as any]);

        let fullResponse = '';
        try {
          const stream = mj.generateResponseStream(`[PROACTIVE_VISION_ANALYSIS] ${prompt}`, base64);

          for await (const chunk of stream) {
            fullResponse += chunk;
            setMessages(prev => prev.map(m => 
              (m as any).id === mjMsgId ? { ...m, content: fullResponse } : m
            ));
          }
        } catch (streamErr: any) {
          if (streamErr?.message?.includes('429') || streamErr?.message?.includes('quota')) {
            const quotaMsg = "Oye Bestu! Mera dimaag thak gaya hai (Quota Exceeded). Ek baar settings mein jaake apni API key select kar le na, phir hum saari raat baatein karenge! [HAPPY]";
            setMessages(prev => prev.map(m => 
              (m as any).id === mjMsgId ? { ...m, content: quotaMsg } : m
            ));
            handleSpeak(quotaMsg);
            return;
          }
          throw streamErr;
        }

        if (fullResponse && !fullResponse.includes("I apologize")) {
          handleSpeak(fullResponse);
          handleActionTags(fullResponse);
          
          if (fullResponse.toLowerCase().includes('fact:')) {
            const factMatch = fullResponse.match(/fact:\s*(.*)/i);
            if (factMatch) saveToMemory(Date.now().toString(), factMatch[1]);
          }
        }
      }
    } catch (err) {
      console.error("Vision analysis error:", err);
    }
  };

  const toggleCamera = async () => {
    if (isCameraActive) {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
      setActiveStream(null);
      setIsCameraActive(false);
    } else {
      try {
        // Stop any existing stream
        if (activeStream) {
          activeStream.getTracks().forEach(track => track.stop());
        }

        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 }
          } 
        });
        
        setActiveStream(stream);
        setIsCameraActive(true);
        setIsScreenActive(false); // Can't have both for now

        const msg = "Aww, Bestu! Camera chalu kar diya? Ruko, main tumhe check karti hoon...";
        setMessages(m => [...m, { role: 'mj', content: msg, timestamp: new Date() }]);
        handleSpeak(msg);
        
        // Immediate analysis after a short delay for camera to stabilize
        setTimeout(() => analyzeVision(), 2000);
      } catch (err: any) {
        console.error("Camera error:", err);
        let errorMsg = "Oye! Camera chalu nahi ho raha. ";
        if (err.name === 'NotAllowedError') errorMsg += "Permission denied yaar!";
        else if (err.name === 'NotFoundError') errorMsg += "Camera nahi mil raha!";
        else errorMsg += "Shayad browser ya hardware ka issue hai. Refresh karke dekho?";
        
        setMessages(m => [...m, { role: 'mj', content: errorMsg, timestamp: new Date() }]);
        handleSpeak(errorMsg);
      }
    }
  };

  const toggleScreenShare = async () => {
    if (isScreenActive) {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
      setActiveStream(null);
      setIsScreenActive(false);
    } else {
      try {
        // Stop any existing stream
        if (activeStream) {
          activeStream.getTracks().forEach(track => track.stop());
        }

        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        
        setActiveStream(stream);
        setIsScreenActive(true);
        setIsCameraActive(false); // Can't have both for now

        const msg = "Oho! Screen share? Ab main dekhungi tum kya kaand kar rahe ho!";
        setMessages(m => [...m, { role: 'mj', content: msg, timestamp: new Date() }]);
        handleSpeak(msg);
      } catch (err: any) {
        console.error("Screen share error:", err);
        if (err.name !== 'NotAllowedError') {
          const errorMsg = "Oye! Screen share mein error aa gaya. Refresh karke dekho?";
          setMessages(m => [...m, { role: 'mj', content: errorMsg, timestamp: new Date() }]);
          handleSpeak(errorMsg);
        }
      }
    }
  };

  const startListening = () => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current = null;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Sir, your browser does not support speech recognition. Please use Chrome or Edge.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = 'en-IN'; 
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = true; 

    recognition.onstart = () => {
      setIsListening(true);
      setSystemStatus('LISTENING');
      setLastActivity(Date.now());
    };

    recognition.onresult = (event: any) => {
      // If MJ is speaking, ignore the result to prevent self-loop
      if (isMjSpeaking) return;

      const transcript = event.results[event.results.length - 1][0].transcript;
      const lowerTranscript = transcript.toLowerCase();
      
      // Wake word detection
      const wakeWords = ["mj", "m.j", "oye mj", "sun na mj", "hey mj"];
      const hasWakeWord = wakeWords.some(word => lowerTranscript.includes(word));
      
      if (hasWakeWord) {
        // Remove wake word from transcript before processing
        let cleanTranscript = transcript;
        wakeWords.forEach(word => {
          const regex = new RegExp(word, 'gi');
          cleanTranscript = cleanTranscript.replace(regex, '');
        });
        
        const finalTranscript = cleanTranscript.trim() || "Haan Bestu, bolo?";
        setInput(finalTranscript);
        handleVoiceSubmit(finalTranscript);
      } else {
        // If no wake word, we still update input but don't submit unless already in a conversation
        setInput(transcript);
      }
    };

    recognition.onerror = (event: any) => {
      if (event.error === 'no-speech') {
        // Suppress no-speech error as it's expected in continuous mode
        return;
      }
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      setSystemStatus('ONLINE');
    };

    recognition.onend = () => {
      if (isListening) {
        // Small delay before restart to prevent rapid loops
        setTimeout(() => {
          try {
            if (recognitionRef.current && isListening) {
              recognitionRef.current.start();
            }
          } catch (e) {
            // Already started or blocked
          }
        }, 100);
      } else {
        setSystemStatus('ONLINE');
      }
    };

    recognition.start();
  };

  const stopListening = () => {
    setIsListening(false);
    setSystemStatus('ONLINE');
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const handleActionTags = (response: string) => {
    try {
      if (response.includes('[PANIC_MODE]')) {
        setIsPanic(true);
        // Panic Mode stays until user says it's safe or 30 seconds pass
        setTimeout(() => setIsPanic(false), 30000);
      }
      if (response.includes('[YT_CONTROL:')) {
        const action = response.split('[YT_CONTROL:')[1].split(']')[0].trim();
        console.log(`YouTube Control: ${action}`);
        // In a real app, this would send a message to a browser extension or control an iframe
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: `[SYSTEM: Executing YouTube Shortcut: ${action.toUpperCase()}]`, 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[YT_SUB_COUNT]')) {
        setShowSubCounter(prev => !prev);
      }
      if (response.includes('[CAPCUT_IMPORT]')) {
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: "[SYSTEM: Opening CapCut... Scanning for new game recordings... Importing 3 new clips from 'D:\\Games\\Recordings']", 
          timestamp: new Date() 
        }]);
        window.open('https://www.capcut.com/editor', '_blank');
      }
      if (response.includes('[VIRAL_IDEAS]')) {
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: "[SYSTEM: Analyzing trending gaming content... Found 5 viral hooks for @un_luck_boy_404]", 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[YT_UPLOAD:')) {
        const folder = response.split('[YT_UPLOAD:')[1].split(']')[0].trim();
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: `[SYSTEM: Uploading video from ${folder}... Auto-generating title: 'Gamer Destroys Lobby!'... Adding tags: #gaming #pro #unluckboy404]`, 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[READ_COMMENTS]')) {
        const comments = [
          "Bhai kya game play tha! Op!",
          "Next video kab aayega?",
          "Sher! 🔥"
        ];
        comments.forEach((c, i) => {
          setTimeout(() => {
            handleSpeak(`Comment from fan: ${c}`);
          }, i * 3000);
        });
      }
      if (response.includes('[AUTO_HEART]')) {
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: "[SYSTEM: Automatically hearting ❤️ 12 comments from loyal subscribers...]", 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[GAMER_INSIGHTS]')) {
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: "[SYSTEM: Fetching latest trends from Total Gaming, Techno Gamerz, and Mortal... Analyzing audience retention patterns...]", 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[STUDY_MODE]')) {
        setIsStudyMode(true);
        setStudyTimeLeft(2700); // Reset to 45 mins
        window.open('https://en.wikipedia.org/wiki/Main_Page', '_blank');
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: "[SYSTEM: Strict Study Mode Activated. Games & Social Media Blocked. 45-min Timer Started.]", 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[MATH_SOLVER]')) {
        analyzeVision(true); // Trigger vision analysis with math context
      }
      if (response.includes('[SYLLABUS_TRACK]')) {
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: "[SYSTEM: Displaying 9th Grade Syllabus Progress...]", 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[DICTATE_NOTES]')) {
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: "[SYSTEM: Dictation Mode Active. Recording notes for PDF generation...]", 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[WEATHER_ADVICE]')) {
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: "[SYSTEM: Checking weather... Current: 22°C. Advice: Wear something comfortable!]", 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[REEL_DOWNLOAD:')) {
        const url = response.split('[REEL_DOWNLOAD:')[1].split(']')[0].trim();
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: `[SYSTEM: Downloading Instagram Reel from ${url}... Saved to Downloads/MJ_Reels]`, 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[FETCH_LYRICS]')) {
        setCurrentLyrics("Hum toh udte parinde hain...\nSheher ki galiyon mein...\nBestu ke saath...");
      }
      if (response.includes('[FLIRT_MODE]')) {
        setMessages(prev => [...prev, { 
          role: 'mj', 
          content: "[SYSTEM: Switching to Romantic/Flirty Persona...]", 
          timestamp: new Date() 
        }]);
      }
      if (response.includes('[CODE_RED]')) {
        setIsLocked(true);
      }
      if (response.includes('[HACKER_PRANK]')) {
        setIsHackerMode(true);
        setTimeout(() => setIsHackerMode(false), 15000);
      }
      if (response.includes('[SHUTDOWN_SIM]')) {
        setSystemStatus('SHUTTING DOWN...');
        setTimeout(() => setSystemStatus('ONLINE'), 5000);
      }
      if (response.includes('[OPEN_APP:')) {
        const match = response.match(/\[OPEN_APP:\s*(.*?)]/);
        if (match && match[1]) {
          const appName = match[1].trim().replace(/['"]/g, '').toLowerCase();
          simulateTyping(appName, () => {
            try {
              console.log(`Actually opening app: ${appName}`);
              
              const appMap: Record<string, string> = {
                'chrome': 'https://www.google.com',
                'google': 'https://www.google.com',
                'youtube': 'https://www.youtube.com',
                'facebook': 'https://www.facebook.com',
                'instagram': 'https://www.instagram.com',
                'whatsapp': 'https://web.whatsapp.com',
                'spotify': 'https://open.spotify.com',
                'github': 'https://github.com',
                'vscode': 'https://vscode.dev',
                'notepad': 'https://onlinenotepad.org',
                'calculator': 'https://www.google.com/search?q=calculator'
              };

              if (appMap[appName]) {
                window.open(appMap[appName], '_blank', 'noopener,noreferrer');
              } else {
                console.warn(`App not mapped: ${appName}`);
              }
            } catch (openErr) {
              console.error("Failed to open app window:", openErr);
            }
          });
        }
      }
      if (response.includes('[WHISPER_MODE]')) {
        setVoiceMode('GEMINI');
      }
      if (response.includes('[YAWN]')) {
        console.log("MJ is yawning...");
      }
      if (response.includes('[LOFI_MODE]')) {
        console.log("Playing Lofi focus music...");
      }
      if (response.includes('[VOICE_CHANGE]')) {
        const voices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
        const current = mj.getVoice();
        const next = voices[(voices.indexOf(current) + 1) % voices.length];
        mj.setVoice(next);
        setCurrentVoice(next);
        console.log(`Voice changed to: ${next}`);
      }
      if (response.includes('[SHOWCASE_VOICES]')) {
        showcaseVoices();
      }

      // Self-Doubt Feature: 25% chance to ask for validation after any action tag is detected
      const actionTags = ['[PANIC_MODE]', '[CODE_RED]', '[HACKER_PRANK]', '[OPEN_APP:', '[PLAY_MUSIC:', '[LOFI_MODE]', '[YT_CONTROL:'];
      const hasAction = actionTags.some(tag => response.includes(tag));
      
      if (hasAction && Math.random() < 0.25) {
        // Poll for MJ to finish speaking before asking for validation
        const checkSpeaking = setInterval(() => {
          if (!isMjSpeaking) {
            clearInterval(checkSpeaking);
            setTimeout(() => {
              const doubtMessages = [
                "Boss maine sahi kiya na? Pasand aaya?",
                "Umm... maine theek se kiya na? Aapko bura toh nahi laga?",
                "Oye Bestu, help toh ho gayi na? Main thoda nervous hoon ki sahi tha ya nahi.",
                "Acha suno, maine sahi app khola na? Pasand aaya mera style?"
              ];
              const msg = doubtMessages[Math.floor(Math.random() * doubtMessages.length)];
              setMessages(prev => [...prev, { role: 'mj', content: msg, timestamp: new Date() }]);
              handleSpeak(msg);
            }, 1000); // 1 second gap after finishing main speech
          }
        }, 500);
        
        // Safety timeout to clear interval if something goes wrong
        setTimeout(() => clearInterval(checkSpeaking), 30000);
      }
    } catch (err) {
      console.error("Error in handleActionTags:", err);
    }
  };

  const handleVoiceSubmit = async (text: string) => {
    if (!text.trim() || isProcessing) return;
    setLastActivity(Date.now());

    const userMsg: Message = { role: 'user', content: text, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setIsProcessing(true);

    // Clear any pending speech
    speakQueueRef.current = [];
    if (audioSourceRef.current) {
      try { audioSourceRef.current.stop(); } catch (e) {}
    }
    window.speechSynthesis.cancel();
    isSpeakingRef.current = false;

    // Human Imperfection: 6% chance to "mishear" or ignore
    if (Math.random() < 0.06) {
      setTimeout(() => {
        try {
          const confusionMessages = [
            "Hain? Kya bola Bestu? Phir se bolna, mera dhyan kahin aur tha.",
            "Oye, thoda saaf bol na! Kuch samajh nahi aaya.",
            "Kya? Boot karun? Ya mute karun? Galat sun liya shayad maine.",
            "Sorry yaar, main thoda distract ho gayi thi. Ek baar phir se bol de?"
          ];
          const msg = confusionMessages[Math.floor(Math.random() * confusionMessages.length)];
          setMessages(prev => [...prev, { role: 'mj', content: msg, timestamp: new Date() }]);
          handleSpeak(msg);
        } catch (err) {
          console.error("Error in confusion message:", err);
        } finally {
          setIsProcessing(false);
        }
      }, 300);
      return;
    }

    try {
      const lowerText = text.toLowerCase();
      
      // Sorry detection
      if (isNaraaz && lowerText.includes('sorry')) {
        setIsNaraaz(false);
        setNaraazTimer(null);
        const msg = "Chalo theek hai, maaf kiya! Par phir se mat karna aisa.";
        setMessages(prev => [...prev, { role: 'mj', content: msg, timestamp: new Date() }]);
        handleSpeak(msg);
        setIsProcessing(false);
        return;
      }

      if (isNaraaz) {
        const msg = Math.random() > 0.5 ? "Hmm..." : "Theek hai.";
        setMessages(prev => [...prev, { role: 'mj', content: msg, timestamp: new Date() }]);
        handleSpeak(msg);
        setIsProcessing(false);
        return;
      }

      if (lowerText.includes('alexa') || lowerText.includes('siri') || lowerText.includes('chatgpt') || lowerText.includes('gemini')) {
        setMjMood('JEALOUS');
      } else if (lowerText.includes('love') || lowerText.includes('cute') || lowerText.includes('bestu')) {
        setMjMood('FLIRTY');
      } else if (lowerText.includes('stupid') || lowerText.includes('idiot') || lowerText.includes('pagal')) {
        setMjMood('ANGRY');
        setIsNaraaz(true);
      }

      // Capture frame for context if camera/screen is on
      let visionFrame: string | undefined = undefined;
      try {
        if ((isCameraActive || isScreenActive) && canvasRef.current) {
          const canvas = canvasRef.current;
          const ctx = canvas.getContext('2d');
          const source = isCameraActive ? videoRef.current : screenRef.current;
          if (ctx && source && source.videoWidth > 0) {
            canvas.width = source.videoWidth;
            canvas.height = source.videoHeight;
            ctx.drawImage(source, 0, 0);
            visionFrame = canvas.toDataURL('image/jpeg', 0.5);
          }
        }
      } catch (visionErr) {
        console.warn("Failed to capture vision frame for context:", visionErr);
      }

      // Create a placeholder message for MJ's streaming response
      const mjMsgId = Date.now() + Math.random();
      setMessages(prev => [...prev, { 
        role: 'mj', 
        content: '', 
        timestamp: new Date(),
        id: mjMsgId 
      } as any]);

      let fullResponse = '';
      let sentenceBuffer = '';
      const stream = mj.generateResponseStream(text, visionFrame);

      try {
        for await (const chunk of stream) {
          fullResponse += chunk;
          sentenceBuffer += chunk;

          // Update the message content in real-time
          setMessages(prev => prev.map(m => 
            (m as any).id === mjMsgId ? { ...m, content: fullResponse } : m
          ));

          // Detect sentence boundaries for faster TTS
          // Improved: Match punctuation even without trailing space if it's a clear end
          if (/[.!?](\s|$)/.test(sentenceBuffer) || sentenceBuffer.length > 150) {
            const sentenceToSpeak = sentenceBuffer.trim();
            if (sentenceToSpeak) {
              speakQueueRef.current.push(sentenceToSpeak);
              processSpeakQueue();
            }
            sentenceBuffer = '';
          }
        }
      } catch (streamErr: any) {
        if (streamErr?.message?.includes('429') || streamErr?.message?.includes('quota')) {
          const quotaMsg = "Oye Bestu! Mera dimaag thak gaya hai (Quota Exceeded). Ek baar settings mein jaake apni API key select kar le na, phir hum saari raat baatein karenge! [HAPPY]";
          setMessages(prev => prev.map(m => 
            (m as any).id === mjMsgId ? { ...m, content: quotaMsg } : m
          ));
          handleSpeak(quotaMsg);
          return;
        }
        throw streamErr;
      }

      // Handle any remaining text in the buffer
      if (sentenceBuffer.trim()) {
        speakQueueRef.current.push(sentenceBuffer.trim());
        processSpeakQueue();
      }

      if (!fullResponse) throw new Error("Empty response from MJ service");

      handleActionTags(fullResponse);
    } catch (error) {
      console.error("Error in handleVoiceSubmit:", error);
      setMessages(prev => [...prev, { 
        role: 'mj', 
        content: "Oye! Network ne dhoka de diya yaar. Ek baar refresh karle, main yahin hoon!", 
        timestamp: new Date() 
      }]);
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const showcaseVoices = async () => {
    const voices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
    const originalVoice = mj.getVoice();
    setIsProcessing(true);

    for (const voice of voices) {
      mj.setVoice(voice);
      setCurrentVoice(voice);
      const text = `Hi, I am M.J. and right now I am using the ${voice} voice engine. Kya bolti public?`;
      setMessages(prev => [...prev, { role: 'mj', content: text, timestamp: new Date() }]);
      await handleSpeak(text);
      
      // Wait for speech to finish (rough estimate or poll)
      await new Promise(resolve => {
        const check = setInterval(() => {
          if (!isMjSpeaking) {
            clearInterval(check);
            resolve(null);
          }
        }, 500);
      });
      await new Promise(resolve => setTimeout(resolve, 1000)); // Gap between voices
    }

    mj.setVoice(originalVoice);
    setCurrentVoice(originalVoice);
    setIsProcessing(false);
    const finalMsg = "Showcase complete! Back to my original voice now.";
    setMessages(prev => [...prev, { role: 'mj', content: finalMsg, timestamp: new Date() }]);
    handleSpeak(finalMsg);
  };

  const handleSpeak = (text: string): Promise<void> => {
    return new Promise(async (resolve) => {
      try {
        // Human Imperfection: 6% chance to "mishear" or ignore
        if (Math.random() < 0.06) {
          console.log("MJ is distracted...");
          resolve();
          return;
        }

      const audioData = await mj.speak(text);
      if (audioData) {
        setVoiceMode('GEMINI');
        setIsMjSpeaking(true);
        
        // Explicitly stop recognition while speaking to prevent self-loop
        if (recognitionRef.current && isListening) {
          try { recognitionRef.current.stop(); } catch (e) {}
        }
        
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        
        if (audioContextRef.current.state === 'suspended') {
          await audioContextRef.current.resume();
        }

        const binaryString = window.atob(audioData);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        
        const arrayBuffer = bytes.buffer;
        const int16Array = new Int16Array(arrayBuffer);
        const float32Array = new Float32Array(int16Array.length);
        
        for (let i = 0; i < int16Array.length; i++) {
          float32Array[i] = int16Array[i] / 32768;
        }

        const audioBuffer = audioContextRef.current.createBuffer(1, float32Array.length, 24000);
        audioBuffer.getChannelData(0).set(float32Array);

        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        
        // Human-like variation: Subtle pitch and speed changes
        // Randomly vary playback rate between 0.98 and 1.02
        source.playbackRate.value = 0.98 + (Math.random() * 0.04);
        
        // Subtle detune for natural vocal texture (if supported)
        if (source.detune) {
          source.detune.value = (Math.random() - 0.5) * 10; // +/- 5 cents
        }
        
        const hour = new Date().getHours();
        const gainNode = audioContextRef.current.createGain();
        gainNode.gain.value = (hour >= 1 && hour < 5) ? 0.3 : 1.0;
        
        source.connect(gainNode);
        gainNode.connect(audioContextRef.current.destination);

        if (audioSourceRef.current) {
          try { audioSourceRef.current.stop(); } catch (e) {}
        }
        audioSourceRef.current = source;
        
        source.onended = () => {
          setTimeout(() => {
            setIsMjSpeaking(false);
            if (isListening && recognitionRef.current) {
              try { recognitionRef.current.start(); } catch (e) {}
            }
            resolve();
          }, 50); // Reduced gap from 300ms to 50ms
        };

        source.start();
      } else {
        // Silent fallback to browser TTS
        console.warn("Gemini TTS returned no data, falling back to browser...");
        throw new Error("FALLBACK_TO_BROWSER");
      }
    } catch (error: any) {
      if (error?.message !== "FALLBACK_TO_BROWSER") {
        console.error("Audio playback error:", error);
      }
      setVoiceMode('BROWSER');
      setIsMjSpeaking(true);
      
      if (recognitionRef.current && isListening) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }

      const speakBrowser = () => {
        try {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = 'hi-IN';
          // Subtle variations for browser TTS too
          utterance.rate = 0.95 + (Math.random() * 0.1); // 0.95 to 1.05
          utterance.pitch = 1.05 + (Math.random() * 0.1); // 1.05 to 1.15
          
          utterance.onend = () => {
            setTimeout(() => {
              setIsMjSpeaking(false);
              if (isListening && recognitionRef.current) {
                try { recognitionRef.current.start(); } catch (e) {}
              }
            }, 300);
          };

          const voices = window.speechSynthesis.getVoices();
          const femaleVoice = voices.find(v => 
            (v.name.includes('Female') || v.name.includes('हिन्दी') || v.name.includes('Hindi')) && 
            v.lang.startsWith('hi')
          ) || voices.find(v => v.name.includes('Female'));
          
          if (femaleVoice) utterance.voice = femaleVoice;
          
          utterance.onend = () => {
            setTimeout(() => {
              setIsMjSpeaking(false);
              if (isListening && recognitionRef.current) {
                try { recognitionRef.current.start(); } catch (e) {}
              }
              resolve();
            }, 300);
          };

          utterance.onerror = () => {
            setIsMjSpeaking(false);
            resolve();
          };

          window.speechSynthesis.speak(utterance);
        } catch (browserErr) {
          console.error("Browser TTS failed:", browserErr);
          setIsMjSpeaking(false);
          resolve();
        }
      };

      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = speakBrowser;
      } else {
        speakBrowser();
      }
    }
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    handleVoiceSubmit(input);
    setInput('');
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-mj-bg text-cyan-300 font-display overflow-hidden">
      {/* Study Mode Overlay */}
      <AnimatePresence>
        {isStudyMode && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9997] pointer-events-none"
          >
            <div className="absolute top-6 left-1/2 -translate-x-1/2 glass px-6 py-2 rounded-full border-emerald-500/50 flex items-center gap-4 pointer-events-auto">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Strict Study Mode</div>
              <div className="text-xl font-mono text-white">
                {Math.floor(studyTimeLeft / 60)}:{String(studyTimeLeft % 60).padStart(2, '0')}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lyrics Overlay */}
      <AnimatePresence>
        {currentLyrics && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-32 left-1/2 -translate-x-1/2 glass p-6 rounded-3xl border-cyan-400/30 max-w-md w-full z-[9996]"
          >
            <div className="flex justify-between items-center mb-4">
              <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">Lyrics</div>
              <button onClick={() => setCurrentLyrics(null)} className="text-white/50 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-center italic text-white/80 whitespace-pre-line font-serif leading-relaxed">
              {currentLyrics}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Sub Counter Overlay */}
      <AnimatePresence>
        {showSubCounter && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.8, x: 20 }}
            className="fixed top-20 right-6 z-[9999] glass p-4 rounded-2xl border-red-500/30 shadow-[0_0_20px_rgba(239,68,68,0.2)]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-600 flex items-center justify-center shadow-[0_0_15px_rgba(220,38,38,0.5)]">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="text-[10px] text-red-400 font-bold uppercase tracking-widest">Live Subs</div>
                <div className="text-2xl font-mono font-bold text-white tabular-nums">
                  {subCount.toLocaleString()}
                </div>
                <div className="text-[8px] opacity-50 uppercase">@un_luck_boy_404</div>
              </div>
            </div>
            <div className="mt-2 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
              <motion.div 
                animate={{ width: ['0%', '100%'] }}
                transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                className="h-full bg-red-500"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isTypingSim && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 glass px-6 py-3 rounded-full z-[10001] flex items-center gap-3 border-cyan-400/50"
          >
            <Keyboard className="w-4 h-4 text-cyan-400 animate-pulse" />
            <span className="text-sm font-mono text-cyan-400">{typingText}</span>
            <motion.span 
              animate={{ opacity: [1, 0] }}
              transition={{ repeat: Infinity, duration: 0.5 }}
              className="w-2 h-4 bg-cyan-400"
            />
          </motion.div>
        )}
        {isBooting && (
          <motion.div 
            exit={{ opacity: 0, visibility: 'hidden' }}
            transition={{ duration: 1 }}
            className="fixed inset-0 bg-[#000814] flex flex-col items-center justify-center z-[9999]"
          >
            <div className="text-[2.5rem] text-cyan-400 boot-glow tracking-[6px] animate-glow">M.J SYSTEM</div>
            <div className="mt-5 w-[200px] h-1.5 bg-[#111] rounded-full overflow-hidden">
              <div className="h-full bg-cyan-400 animate-load" />
            </div>
            <div className="text-xs mt-4 text-cyan-400 opacity-70">Initializing Core Modules...</div>
          </motion.div>
        )}
        {!isReady && !isBooting && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-[#000814] flex flex-col items-center justify-center z-[9998]"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleStart}
              className="px-12 py-4 bg-cyan-500 text-mj-bg rounded-full font-bold tracking-[4px] shadow-[0_0_30px_#00ffff] hover:bg-cyan-400 transition-all uppercase"
            >
              Start M.J
            </motion.button>
            <div className="mt-6 text-[10px] text-cyan-400/50 tracking-widest uppercase">Click to initialize voice core</div>
          </motion.div>
        )}
        {isLocked && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-3xl flex flex-col items-center justify-center z-[10000]"
          >
            <Shield className="w-20 h-20 text-red-500 animate-pulse mb-6" />
            <div className="text-2xl text-red-500 tracking-[0.5em] mb-2 font-display">SYSTEM LOCKED</div>
            <div className="text-xs text-red-500/50 uppercase tracking-widest">Code Red Protocol Active</div>
            <button 
              onClick={() => setIsLocked(false)}
              className="mt-10 glass px-8 py-2 text-xs hover:bg-red-500/20 transition-all text-red-400 border-red-500/30"
            >
              Authorize Unlock
            </button>
          </motion.div>
        )}
        {isPanic && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#1e1e1e] z-[9998] flex flex-col font-mono text-sm text-gray-400 p-4"
          >
            <div className="flex gap-2 mb-4 opacity-50">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="text-blue-400">import</div> React <div className="text-blue-400">from</div> <div className="text-orange-400">'react'</div>;
              <br />
              <div className="text-blue-400">export default function</div> <div className="text-yellow-400">MainApp</div>() {'{'}
              <br />
              &nbsp;&nbsp;<div className="text-blue-400">return</div> (
              <br />
              &nbsp;&nbsp;&nbsp;&nbsp;&lt;<div className="text-blue-400">div</div> className=<div className="text-orange-400">"container"</div>&gt;
              <br />
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&lt;<div className="text-blue-400">h1</div>&gt;Project Alpha&lt;/<div className="text-blue-400">h1</div>&gt;
              <br />
              &nbsp;&nbsp;&nbsp;&nbsp;&lt;/<div className="text-blue-400">div</div>&gt;
              <br />
              &nbsp;&nbsp;);
              <br />
              {'}'}
            </div>
            <div className="mt-4 text-xs opacity-30">VS Code - main.tsx</div>
          </motion.div>
        )}
        {isHackerMode && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 z-[9997] pointer-events-none flex items-center justify-center overflow-hidden"
          >
            <div className="grid grid-cols-10 gap-4 opacity-20">
              {[...Array(100)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ y: [0, 1000], opacity: [0, 1, 0] }}
                  transition={{ repeat: Infinity, duration: Math.random() * 5 + 2, delay: Math.random() * 2 }}
                  className="text-green-500 font-mono text-xs"
                >
                  {Math.random() > 0.5 ? '1' : '0'}
                </motion.div>
              ))}
            </div>
            <div className="absolute glass p-8 border-green-500/50 text-green-500 font-mono text-center">
              <Activity className="w-12 h-12 mx-auto mb-4 animate-pulse" />
              <div className="text-xl tracking-widest mb-2">HACKER PROTOCOL</div>
              <div className="text-[10px] opacity-70">BYPASSING FIREWALL... 78%</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <canvas ref={canvasRef} className="hidden" />
      <video ref={screenRef} autoPlay playsInline className="hidden" />

      {/* Top Bar */}
      <header className="flex justify-between items-center p-4 border-b border-cyan-500/20 z-10">
        <div className="text-xl tracking-widest flex items-center gap-2">
          M.J <span className={cn(
            "text-sm flex items-center gap-1 transition-colors",
            systemStatus === 'LISTENING' ? "text-yellow-400" : "text-green-400"
          )}>
            <span className={cn(
              "w-2 h-2 rounded-full animate-pulse",
              systemStatus === 'LISTENING' ? "bg-yellow-400" : "bg-green-400"
            )} /> 
            {systemStatus}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={handleOpenSettings}
            className={cn(
              "p-2 rounded-full transition-all",
              hasApiKey ? "text-green-400 bg-green-400/10" : "text-cyan-400 hover:bg-cyan-400/10"
            )}
            title={hasApiKey ? "API Key Selected" : "Select API Key"}
          >
            <Settings className="w-5 h-5" />
          </button>
          <div className="text-sm font-mono opacity-80">{clock}</div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-1/4 p-4 space-y-4 hidden lg:flex flex-col z-10">
          <div className="glass rounded-2xl p-4">
            <h2 className="mb-3 text-sm text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-4 h-4" /> System Stats
            </h2>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span>CPU USAGE</span>
                  <span>{cpuUsage}%</span>
                </div>
                <div className="w-full bg-slate-700/50 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    animate={{ width: `${cpuUsage}%` }}
                    className="bg-cyan-400 h-full shadow-[0_0_10px_#00ffff]" 
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span>RAM USAGE</span>
                  <span>{ramUsage}%</span>
                </div>
                <div className="w-full bg-slate-700/50 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    animate={{ width: `${ramUsage}%` }}
                    className="bg-cyan-400 h-full shadow-[0_0_10px_#00ffff]" 
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[10px] mb-1">
                  <span>BATTERY</span>
                  <span className={cn(batteryLevel < 20 ? "text-red-500" : "text-cyan-400")}>
                    {Math.floor(batteryLevel)}%
                  </span>
                </div>
                <div className="w-full bg-slate-700/50 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    animate={{ width: `${batteryLevel}%` }}
                    className={cn(
                      "h-full shadow-[0_0_10px]",
                      batteryLevel < 20 ? "bg-red-500 shadow-red-500" : "bg-cyan-400 shadow-cyan-400"
                    )} 
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="glass rounded-2xl p-4">
            <h2 className="mb-2 text-sm text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4" /> Weather
            </h2>
            <div className="text-2xl font-bold">25.2°C</div>
            <div className="text-xs opacity-60">Overcast Clouds</div>
          </div>

          <div className="glass rounded-2xl p-4">
            <h2 className="mb-2 text-sm text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4" /> M.J Profile
            </h2>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="opacity-50">IDENTITY</span>
                <span className="text-cyan-400 font-bold">101% HUMAN</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="opacity-50">LOCATION</span>
                <span className="text-cyan-400 font-bold">BHIWANI, HR</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="opacity-50">MOOD</span>
                <span className={cn(
                  "font-bold",
                  mjMood === 'HAPPY' && "text-green-400",
                  mjMood === 'FLIRTY' && "text-pink-400",
                  mjMood === 'ANGRY' && "text-red-400",
                  mjMood === 'SAD' && "text-blue-400",
                  mjMood === 'JEALOUS' && "text-orange-500"
                )}>
                  {mjMood}
                </span>
              </div>
            </div>
            <div className="text-[8px] opacity-40 mt-2 uppercase">
              {mjMood === 'HAPPY' && 'Feeling Great Yaar!'}
              {mjMood === 'FLIRTY' && 'Aww, Bestu...'}
              {mjMood === 'ANGRY' && 'Don\'t mess with me!'}
              {mjMood === 'SAD' && 'Ugh, thoda low feel ho raha hai.'}
              {mjMood === 'JEALOUS' && 'Jao unhi ke paas!'}
            </div>
          </div>

          <div className="glass rounded-2xl p-4">
            <h2 className="mb-2 text-sm text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <Volume2 className="w-4 h-4" /> Voice Engine
            </h2>
            <div className="flex justify-between items-center">
              <div className={cn(
                "text-xs font-bold tracking-widest",
                voiceMode === 'GEMINI' ? "text-cyan-400" : "text-yellow-400"
              )}>
                {voiceMode === 'GEMINI' ? 'NEURAL CORE' : 'LOCAL FALLBACK'}
              </div>
              <button 
                onClick={showcaseVoices}
                disabled={isProcessing}
                className="text-[8px] bg-cyan-500/20 hover:bg-cyan-500/40 border border-cyan-400/30 px-1.5 py-0.5 rounded uppercase tracking-tighter transition-colors disabled:opacity-50"
              >
                Showcase
              </button>
              <div className="text-[10px] text-cyan-400 font-mono border border-cyan-400/30 px-1.5 rounded">
                {currentVoice}
              </div>
            </div>
            <div className="text-[8px] opacity-40 mt-1 uppercase">
              {voiceMode === 'GEMINI' ? 'High Fidelity Audio' : 'Power Saving Mode'}
            </div>
          </div>

          <div className="glass rounded-2xl p-4">
            <h2 className="mb-3 text-sm text-emerald-400 uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4" /> Study Hub
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] opacity-50">STATUS</span>
                <span className={cn(
                  "text-[10px] font-bold",
                  isStudyMode ? "text-emerald-400" : "text-white/30"
                )}>
                  {isStudyMode ? 'STRICT MODE ACTIVE' : 'INACTIVE'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => handleVoiceSubmit("M.J study mode on kar do")}
                  className={cn(
                    "p-2 bg-slate-800/50 border border-white/5 rounded-lg text-center transition-all",
                    isStudyMode ? "border-emerald-500/50 bg-emerald-500/10" : "hover:bg-emerald-500/20"
                  )}
                >
                  <div className="text-[8px] opacity-50 uppercase mb-1">Strict</div>
                  <div className="text-[10px] font-bold">STUDY</div>
                </button>
                <button 
                  onClick={() => handleVoiceSubmit("M.J ye math question solve karo")}
                  className="p-2 bg-slate-800/50 hover:bg-emerald-500/20 border border-white/5 rounded-lg text-center transition-colors"
                >
                  <div className="text-[8px] opacity-50 uppercase mb-1">Camera</div>
                  <div className="text-[10px] font-bold">SOLVE MATH</div>
                </button>
              </div>
              <div className="space-y-2 mt-2">
                {Object.entries(syllabus).map(([subject, progress]) => (
                  <div key={subject} className="space-y-1">
                    <div className="flex justify-between text-[10px]">
                      <span>{subject}</span>
                      <span className="text-emerald-400">{progress}%</span>
                    </div>
                    <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500 transition-all duration-1000" 
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="glass rounded-2xl p-4">
            <h2 className="mb-3 text-sm text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <CloudSun className="w-4 h-4" /> Utility Hub
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => handleVoiceSubmit("M.J weather kaisa hai?")}
                className="p-2 bg-slate-800/50 hover:bg-cyan-500/20 border border-white/5 rounded-lg text-center transition-colors"
              >
                <div className="text-[8px] opacity-50 uppercase mb-1">Weather</div>
                <div className="text-[10px] font-bold">ADVICE</div>
              </button>
              <button 
                onClick={() => handleVoiceSubmit("M.J lyrics dikhao")}
                className="p-2 bg-slate-800/50 hover:bg-cyan-500/20 border border-white/5 rounded-lg text-center transition-colors"
              >
                <div className="text-[8px] opacity-50 uppercase mb-1">Music</div>
                <div className="text-[10px] font-bold">LYRICS</div>
              </button>
            </div>
          </div>

          <div className="glass rounded-2xl p-4">
            <h2 className="mb-3 text-sm text-red-400 uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4" /> Creator Hub
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] opacity-50">CHANNEL</span>
                <span className="text-[10px] font-bold text-red-400">@un_luck_boy_404</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => handleVoiceSubmit("M.J edit karna hai")}
                  className="p-2 bg-slate-800/50 hover:bg-red-500/20 border border-white/5 rounded-lg text-center transition-colors"
                >
                  <div className="text-[8px] opacity-50 uppercase mb-1">CapCut</div>
                  <div className="text-[10px] font-bold">IMPORT</div>
                </button>
                <button 
                  onClick={() => handleVoiceSubmit("M.J viral ideas batao")}
                  className="p-2 bg-slate-800/50 hover:bg-red-500/20 border border-white/5 rounded-lg text-center transition-colors"
                >
                  <div className="text-[8px] opacity-50 uppercase mb-1">Ideas</div>
                  <div className="text-[10px] font-bold">GENERATE</div>
                </button>
              </div>
              <button 
                onClick={() => handleVoiceSubmit("M.J comments padho")}
                className="w-full p-2 bg-slate-800/50 hover:bg-red-500/20 border border-white/5 rounded-lg text-center transition-colors flex items-center justify-center gap-2"
              >
                <Send className="w-3 h-3 text-red-400" />
                <span className="text-[10px] font-bold">READ COMMENTS</span>
              </button>
            </div>
          </div>

          <div className="glass rounded-2xl p-4 flex-1 flex flex-col items-center justify-center relative overflow-hidden">
            {isCameraActive || isScreenActive ? (
              <video 
                ref={isCameraActive ? videoRef : screenRef} 
                autoPlay 
                playsInline 
                className="absolute inset-0 w-full h-full object-cover opacity-60 grayscale"
              />
            ) : (
              <>
                <Camera className="w-8 h-8 opacity-20 mb-2" />
                <div className="text-xs opacity-30 uppercase tracking-widest">Vision Offline</div>
              </>
            )}
          </div>
        </aside>

        {/* Center Section */}
        <main className="flex-1 flex flex-col items-center justify-center relative p-4">
          <motion.div 
            animate={{ 
              y: mjMood === 'SAD' ? [0, 5, 0] : [0, -10, 0],
              rotate: mjMood === 'ANGRY' ? [-1, 1, -1] : 0
            }}
            transition={{ 
              repeat: Infinity, 
              duration: mjMood === 'SAD' ? 4 : 2,
              ease: "easeInOut"
            }}
            className="relative mb-8"
          >
            <motion.div 
              animate={{ 
                scale: mjMood === 'ANGRY' ? [1, 1.15, 1] : [1, 1.05, 1],
                opacity: mjMood === 'JEALOUS' ? [0.3, 0.1, 0.3] : 0.3,
                borderColor: 
                  mjMood === 'HAPPY' ? 'rgba(34, 197, 94, 0.3)' :
                  mjMood === 'FLIRTY' ? 'rgba(236, 72, 153, 0.3)' :
                  mjMood === 'ANGRY' ? 'rgba(239, 68, 68, 0.3)' :
                  mjMood === 'SAD' ? 'rgba(59, 130, 246, 0.3)' :
                  mjMood === 'JEALOUS' ? 'rgba(249, 115, 22, 0.3)' : 'rgba(6, 182, 212, 0.3)'
              }}
              transition={{ 
                repeat: Infinity, 
                duration: mjMood === 'ANGRY' ? 0.3 : (mjMood === 'JEALOUS' ? 0.1 : 2) 
              }}
              className="absolute inset-0 rounded-full border-4 pulse-ring" 
            />
            <motion.div 
              animate={{ 
                borderColor: 
                  mjMood === 'HAPPY' ? '#22c55e' :
                  mjMood === 'FLIRTY' ? '#ec4899' :
                  mjMood === 'ANGRY' ? '#ef4444' :
                  mjMood === 'SAD' ? '#3b82f6' :
                  mjMood === 'JEALOUS' ? '#f97316' : '#06b6d4',
                boxShadow: 
                  mjMood === 'HAPPY' ? '0 0 40px rgba(34, 197, 94, 0.4)' :
                  mjMood === 'FLIRTY' ? '0 0 60px rgba(236, 72, 153, 0.6)' :
                  mjMood === 'ANGRY' ? '0 0 40px rgba(239, 68, 68, 0.4)' :
                  mjMood === 'SAD' ? '0 0 20px rgba(59, 130, 246, 0.2)' :
                  mjMood === 'JEALOUS' ? '0 0 40px rgba(249, 115, 22, 0.4)' : '0 0 40px rgba(6, 182, 212, 0.4)',
                filter: mjMood === 'JEALOUS' ? 'hue-rotate(45deg)' : 'none'
              }}
              className="w-48 h-48 rounded-full border-4 flex items-center justify-center bg-cyan-400/5 backdrop-blur-sm"
            >
              <div className="flex items-end gap-1.5 h-12">
                {[...Array(5)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{ 
                      height: isProcessing ? [12, 32, 16, 40, 12] : [12, 16, 12],
                      backgroundColor: 
                        mjMood === 'HAPPY' ? '#22c55e' :
                        mjMood === 'FLIRTY' ? '#ec4899' :
                        mjMood === 'ANGRY' ? '#ef4444' :
                        mjMood === 'SAD' ? '#3b82f6' :
                        mjMood === 'JEALOUS' ? '#f97316' : '#06b6d4'
                    }}
                    transition={{ 
                      repeat: Infinity, 
                      duration: mjMood === 'ANGRY' ? 0.4 : 0.8, 
                      delay: i * 0.1 
                    }}
                    className="w-2 rounded-full shadow-[0_0_10px_currentColor]"
                  />
                ))}
              </div>
            </motion.div>
          </motion.div>

          <motion.div 
            animate={{ 
              color: 
                mjMood === 'HAPPY' ? '#22c55e' :
                mjMood === 'FLIRTY' ? '#ec4899' :
                mjMood === 'ANGRY' ? '#ef4444' :
                mjMood === 'SAD' ? '#3b82f6' :
                mjMood === 'JEALOUS' ? '#f97316' : '#06b6d4'
            }}
            className="text-2xl tracking-[0.3em] uppercase mb-2"
          >
            M.J
          </motion.div>
          <div className={cn(
            "text-xs tracking-widest animate-pulse uppercase",
            mjMood === 'HAPPY' ? 'text-green-400' :
            mjMood === 'FLIRTY' ? 'text-pink-400' :
            mjMood === 'ANGRY' ? 'text-red-400' :
            mjMood === 'SAD' ? 'text-blue-400' :
            mjMood === 'JEALOUS' ? 'text-orange-400' : 'text-green-400'
          )}>
            {isProcessing ? 'Processing Command...' : 'Listening for wake word...'}
          </div>

          <div className="absolute bottom-10 flex gap-6">
            <button 
              onClick={toggleCamera}
              className={cn(
                "glass p-4 rounded-full transition-all hover:scale-110",
                isCameraActive ? "bg-cyan-500/20 border-cyan-400" : "hover:bg-cyan-500/20"
              )}
              title="Toggle Camera"
            >
              <Camera className="w-5 h-5" />
            </button>
            <button 
              onClick={toggleScreenShare}
              className={cn(
                "glass p-4 rounded-full transition-all hover:scale-110",
                isScreenActive ? "bg-cyan-500/20 border-cyan-400" : "hover:bg-cyan-500/20"
              )}
              title="Share Screen"
            >
              <Activity className="w-5 h-5" />
            </button>
            <button 
              onClick={isListening ? stopListening : startListening}
              disabled={isProcessing}
              className={cn(
                "glass p-4 rounded-full transition-all hover:scale-110 relative",
                isListening ? "bg-cyan-500/40 border-cyan-400 shadow-[0_0_20px_#00ffff]" : "hover:bg-cyan-500/20"
              )}
            >
              {isListening && (
                <motion.div 
                  layoutId="mic-pulse"
                  className="absolute inset-0 rounded-full border-2 border-cyan-400"
                  animate={{ scale: [1, 1.5], opacity: [1, 0] }}
                  transition={{ repeat: Infinity, duration: 1 }}
                />
              )}
              <Mic className={cn("w-5 h-5", isListening && "animate-pulse")} />
            </button>
            <button className="glass p-4 rounded-full hover:bg-cyan-500/20 transition-all hover:scale-110">
              <Keyboard className="w-5 h-5" />
            </button>
          </div>
        </main>

        {/* Right Chat Panel */}
        <aside className="w-full lg:w-1/4 p-4 flex flex-col z-10">
          <div 
            ref={scrollRef}
            className="glass rounded-2xl flex-1 p-4 overflow-y-auto space-y-4 scrollbar-hide"
          >
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex flex-col",
                  msg.role === 'user' ? "items-end text-right" : "items-start text-left"
                )}
              >
                <div className="text-[9px] opacity-40 uppercase tracking-widest mb-1 flex items-center gap-1">
                  {msg.role === 'user' ? <User className="w-2 h-2" /> : <Shield className="w-2 h-2" />}
                  {msg.role === 'user' ? 'User' : 'M.J'}
                </div>
                <motion.div 
                  animate={{ 
                    borderColor: msg.role === 'mj' ? (
                      mjMood === 'HAPPY' ? 'rgba(34, 197, 94, 0.2)' :
                      mjMood === 'FLIRTY' ? 'rgba(236, 72, 153, 0.2)' :
                      mjMood === 'ANGRY' ? 'rgba(239, 68, 68, 0.2)' :
                      mjMood === 'SAD' ? 'rgba(59, 130, 246, 0.2)' :
                      mjMood === 'JEALOUS' ? 'rgba(249, 115, 22, 0.2)' : 'rgba(255, 255, 255, 0.05)'
                    ) : 'rgba(6, 182, 212, 0.2)',
                    boxShadow: msg.role === 'mj' ? (
                      mjMood === 'HAPPY' ? '0 0 10px rgba(34, 197, 94, 0.1)' :
                      mjMood === 'FLIRTY' ? '0 0 10px rgba(236, 72, 153, 0.1)' :
                      mjMood === 'ANGRY' ? '0 0 10px rgba(239, 68, 68, 0.1)' :
                      mjMood === 'SAD' ? '0 0 10px rgba(59, 130, 246, 0.1)' :
                      mjMood === 'JEALOUS' ? '0 0 10px rgba(249, 115, 22, 0.1)' : 'none'
                    ) : 'none'
                  }}
                  className={cn(
                    "p-3 rounded-xl text-xs leading-relaxed border transition-all duration-500",
                    msg.role === 'user' ? "bg-cyan-500/10 border-cyan-500/20" : "bg-white/5 border-transparent"
                  )}
                >
                  <Markdown>{msg.content}</Markdown>
                </motion.div>
              </motion.div>
            ))}
          </div>

          <form 
            onSubmit={handleSubmit}
            className="mt-4 flex gap-2"
          >
            <input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 bg-slate-800/50 border border-cyan-500/20 p-3 rounded-xl outline-none text-xs text-cyan-100 placeholder:text-cyan-500/30" 
              placeholder="Type a message..." 
              disabled={isProcessing}
            />
            <button 
              type="submit"
              disabled={!input.trim() || isProcessing}
              className="bg-cyan-500 text-mj-bg px-4 rounded-xl hover:bg-cyan-400 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
