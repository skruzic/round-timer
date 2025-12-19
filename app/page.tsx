"use client";

import { useState, useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Play, Pause, Square, Maximize, Minimize, RotateCcw, Moon, Sun } from "lucide-react";

type TimerStatus = "idle" | "work" | "rest" | "finished";

export default function TimerApp() {
  const { theme, setTheme } = useTheme();
  // Configuration State
  const [rounds, setRounds] = useState(3);
  const [workMinutes, setWorkMinutes] = useState(0);
  const [workSeconds, setWorkSeconds] = useState(30);
  const [restMinutes, setRestMinutes] = useState(0);
  const [restSeconds, setRestSeconds] = useState(10);

  // Runtime State
  const [status, setStatus] = useState<TimerStatus>("idle");
  const [currentRound, setCurrentRound] = useState(1);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  
  // Refs for accurate timing
  const endTimeRef = useRef<number | null>(null);

  // Fullscreen
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Audio Logic
  const playAlarm = (count: number) => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      // Square wave for visibility/noise
      osc.type = 'square';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      
      const now = ctx.currentTime;
      const beepDuration = 0.6;
      const pauseDuration = 0.2;
      const volume = 0.2;

      // Initial silence
      gain.gain.setValueAtTime(0, now);

      // Schedule beeps
      for (let i = 0; i < count; i++) {
        const startTime = now + i * (beepDuration + pauseDuration);
        const endTime = startTime + beepDuration;
        
        // Instant on/off (no envelope/ramps)
        gain.gain.setValueAtTime(volume, startTime);
        gain.gain.setValueAtTime(0, endTime);
      }

      osc.start(now);
      osc.stop(now + count * (beepDuration + pauseDuration));
    } catch (e) {
      console.error("Audio play failed", e);
    }
  };

  // Timer Logic
  const startTimer = () => {
    if (status === "idle" || status === "finished") {
      // Initial start
      playAlarm(1);
      setStatus("work");
      setCurrentRound(1);
      const totalWorkSeconds = workMinutes * 60 + workSeconds;
      setTimeLeft(totalWorkSeconds);
      endTimeRef.current = Date.now() + totalWorkSeconds * 1000;
    } else {
      // Resume
      if (timeLeft > 0) {
        endTimeRef.current = Date.now() + timeLeft * 1000;
      }
    }
    setIsRunning(true);
  };

  const pauseTimer = () => {
    setIsRunning(false);
    endTimeRef.current = null;
  };

  const stopTimer = () => {
    setIsRunning(false);
    setStatus("idle");
    endTimeRef.current = null;
    setCurrentRound(1);
  };

  const tick = () => {
    if (!isRunning || !endTimeRef.current) return;

    const now = Date.now();
    const remaining = Math.ceil((endTimeRef.current - now) / 1000);

    if (remaining <= 0) {
      // Phase finished
      handlePhaseComplete();
    } else {
      setTimeLeft(remaining);
    }
  };

  const handlePhaseComplete = () => {
    if (status === "work") {
      playAlarm(3);
      if (currentRound < rounds) {
        // Switch to rest
        setStatus("rest");
        const totalRestSeconds = restMinutes * 60 + restSeconds;
        setTimeLeft(totalRestSeconds);
        endTimeRef.current = Date.now() + totalRestSeconds * 1000;
      } else {
        // All rounds done
        setStatus("finished");
        setIsRunning(false);
        endTimeRef.current = null;
        setTimeLeft(0);
      }
    } else if (status === "rest") {
      playAlarm(1);
      // Switch to work, next round
      setStatus("work");
      setCurrentRound((prev) => prev + 1);
      const totalWorkSeconds = workMinutes * 60 + workSeconds;
      setTimeLeft(totalWorkSeconds);
      endTimeRef.current = Date.now() + totalWorkSeconds * 1000;
    }
  };

  useEffect(() => {
    if (isRunning) {
      const interval = setInterval(tick, 100);
      return () => clearInterval(interval);
    }
  }, [isRunning, status, currentRound, rounds, workMinutes, workSeconds, restMinutes, restSeconds]);


  // Formatting
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const getPhaseColor = () => {
    switch (status) {
      case "work": return "bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800";
      case "rest": return "bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800";
      case "finished": return "bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800";
      default: return "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100";
    }
  };

  if (status === "idle") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4">
        <div className="absolute top-4 right-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Sun className="h-6 w-6 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-6 w-6 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
          </Button>
        </div>
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl text-center">Bridge Timer Setup</CardTitle>
            <CardDescription className="text-center">Configure tournament rounds</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="rounds">Number of Rounds</Label>
              <Input
                id="rounds"
                type="number"
                min="1"
                value={rounds}
                onChange={(e) => setRounds(parseInt(e.target.value) || 1)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Play Duration</Label>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      type="number"
                      min="0"
                      placeholder="Min"
                      value={workMinutes}
                      onChange={(e) => setWorkMinutes(parseInt(e.target.value) || 0)}
                    />
                    <span className="text-xs text-muted-foreground">Min</span>
                  </div>
                  <div className="flex-1">
                    <Input
                      type="number"
                      min="0"
                      max="59"
                      placeholder="Sec"
                      value={workSeconds}
                      onChange={(e) => setWorkSeconds(parseInt(e.target.value) || 0)}
                    />
                    <span className="text-xs text-muted-foreground">Sec</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Change Duration</Label>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      type="number"
                      min="0"
                      placeholder="Min"
                      value={restMinutes}
                      onChange={(e) => setRestMinutes(parseInt(e.target.value) || 0)}
                    />
                    <span className="text-xs text-muted-foreground">Min</span>
                  </div>
                  <div className="flex-1">
                    <Input
                      type="number"
                      min="0"
                      max="59"
                      placeholder="Sec"
                      value={restSeconds}
                      onChange={(e) => setRestSeconds(parseInt(e.target.value) || 0)}
                    />
                    <span className="text-xs text-muted-foreground">Sec</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" size="lg" onClick={startTimer}>
              <Play className="mr-2 h-4 w-4" /> Start Tournament
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 transition-colors duration-500 ${
      status === "work" ? "bg-green-50 dark:bg-green-950/30" : 
      status === "rest" ? "bg-red-50 dark:bg-red-950/30" : 
      "bg-zinc-50 dark:bg-zinc-950"
    }`}>
      <div className="absolute top-4 right-4 z-50 flex gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          <Sun className="h-6 w-6 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-6 w-6 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
        <Button variant="ghost" size="icon" onClick={toggleFullscreen}>
          {isFullscreen ? <Minimize className="h-6 w-6" /> : <Maximize className="h-6 w-6" />}
        </Button>
      </div>

      <Card className={`transition-all duration-300 ${
        isFullscreen 
          ? `fixed inset-0 w-screen h-screen max-w-none rounded-none border-none shadow-none z-10 flex flex-col justify-between ${getPhaseColor()}` 
          : `w-full max-w-md border-2 shadow-xl ${getPhaseColor()}`
      }`}>
        <CardHeader className="text-center space-y-1">
          <CardTitle className="text-4xl font-bold uppercase tracking-wider">
            {status === "finished" ? "Tournament Complete" : status === "work" ? "Play" : status === "rest" ? "Change" : status}
          </CardTitle>
          {status !== "finished" && (
            <CardDescription className="text-lg font-medium opacity-90">
              Round {currentRound} of {rounds}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className={`flex flex-col items-center justify-center ${isFullscreen ? "flex-1" : "py-12"}`}>
          <div className={`font-black tabular-nums tracking-tight leading-none ${isFullscreen ? "text-[25vw]" : "text-8xl"}`}>
            {formatTime(timeLeft)}
          </div>
        </CardContent>
        <CardFooter className="flex justify-center gap-4 pb-8">
          {status === "finished" ? (
            <Button size="lg" onClick={stopTimer} className="w-full">
              <RotateCcw className="mr-2 h-4 w-4" /> New Tournament
            </Button>
          ) : (
            <>
              <Button
                size="lg"
                variant={isRunning ? "secondary" : "default"}
                className="w-32"
                onClick={isRunning ? pauseTimer : startTimer}
              >
                {isRunning ? (
                  <>
                    <Pause className="mr-2 h-4 w-4" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" /> Resume
                  </>
                )}
              </Button>
              <Button size="lg" variant="destructive" className="w-32" onClick={stopTimer}>
                <Square className="mr-2 h-4 w-4" /> Stop
              </Button>
            </>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
