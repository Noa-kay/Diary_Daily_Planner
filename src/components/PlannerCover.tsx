import React, { useState, useEffect } from 'react';
import { Lock, Unlock, Delete, KeyRound, ArrowLeft } from 'lucide-react';
import { playGentleChime } from '../services/soundService';
import { hashRecoveryAnswer } from '../services/pinRecovery';

interface PlannerCoverProps {
  isLocked?: boolean;
  currentPin?: string;
  recoveryQuestion?: string;
  recoveryAnswerHash?: string;
  onResetPin?: (newPin: string) => void;
  onUnlock?: () => void;
  onOpen: () => void;
  userDisplayName?: string;
}

export const PlannerCover: React.FC<PlannerCoverProps> = ({
  isLocked = true,
  currentPin = '2006',
  recoveryQuestion,
  recoveryAnswerHash,
  onResetPin,
  onUnlock,
  onOpen,
  userDisplayName = 'My Planner',
}) => {
  const [isOpening, setIsOpening] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const hasSecurityQuestion = Boolean(recoveryQuestion?.trim() && recoveryAnswerHash);

  const [coverMode, setCoverMode] = useState<'keypad' | 'recover' | 'setNewPin'>('keypad');
  const [answerInput, setAnswerInput] = useState('');
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [setNewPinStep, setSetNewPinStep] = useState<'enter' | 'confirm'>('enter');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [isStepTransitioning, setIsStepTransitioning] = useState(false);

  useEffect(() => {
    setPinInput('');
    setError(false);
  }, [currentPin]);

  const isMatch = (code: string) => {
    return Boolean(currentPin) && code === currentPin;
  };

  const handleDigit = (digit: string) => {
    if (isOpening || isSuccess || isStepTransitioning) return;

    if (coverMode === 'keypad') {
      if (pinInput.length < 4) {
        const next = pinInput + digit;
        setPinInput(next);
        setError(false);

        if (next.length === 4) {
          if (isMatch(next)) {
            triggerBookOpen();
          } else {
            setError(true);
            setTimeout(() => {
              setPinInput('');
              setError(false);
            }, 600);
          }
        }
      }
      return;
    }

    if (coverMode === 'setNewPin') {
      setRecoveryError(null);
      if (setNewPinStep === 'enter') {
        if (newPin.length < 4) {
          const next = newPin + digit;
          setNewPin(next);
          if (next.length === 4) {
            setIsStepTransitioning(true);
            setTimeout(() => {
              setSetNewPinStep('confirm');
              setConfirmNewPin('');
              setIsStepTransitioning(false);
            }, 220);
          }
        }
      } else if (confirmNewPin.length < 4) {
        const next = confirmNewPin + digit;
        setConfirmNewPin(next);
        if (next.length === 4) {
          if (next === newPin) {
            onResetPin?.(next);
            triggerBookOpen();
          } else {
            setError(true);
            setIsStepTransitioning(true);
            setRecoveryError("Codes didn't match — choose your new code again");
            setTimeout(() => {
              setNewPin('');
              setConfirmNewPin('');
              setSetNewPinStep('enter');
              setError(false);
              setIsStepTransitioning(false);
            }, 650);
          }
        }
      }
    }
  };

  const triggerBookOpen = () => {
    setIsSuccess(true);
    playGentleChime();
    setTimeout(() => {
      setIsOpening(true);
      // Let the 1.1s 3D flip animation complete smoothly before transitioning
      setTimeout(() => {
        onUnlock?.();
        onOpen();
      }, 1050);
    }, 180);
  };

  const handleDelete = () => {
    if (isOpening || isSuccess || isStepTransitioning) return;
    if (coverMode === 'keypad') {
      setPinInput((prev) => prev.slice(0, -1));
      setError(false);
      return;
    }
    if (coverMode === 'setNewPin') {
      setError(false);
      setRecoveryError(null);
      if (setNewPinStep === 'enter') {
        setNewPin((prev) => prev.slice(0, -1));
      } else {
        setConfirmNewPin((prev) => prev.slice(0, -1));
      }
    }
  };

  const openRecoveryMode = () => {
    setAnswerInput('');
    setRecoveryError(null);
    setError(false);
    setCoverMode('recover');
  };

  const handleVerifyRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);

    if (!hasSecurityQuestion) return;

    if (!answerInput.trim()) {
      setRecoveryError('Please enter your answer.');
      return;
    }

    const hashed = await hashRecoveryAnswer(answerInput);
    if (hashed === recoveryAnswerHash) {
      setNewPin('');
      setConfirmNewPin('');
      setSetNewPinStep('enter');
      setError(false);
      setRecoveryError(null);
      setCoverMode('setNewPin');
      return;
    }

    setRecoveryError('Answer does not match.');
  };

  // Keyboard support for typing PIN directly
  useEffect(() => {
    if (isOpening || isSuccess || coverMode === 'recover') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Enter' && coverMode === 'keypad' && !isLocked) {
        e.preventDefault();
        triggerBookOpen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pinInput, newPin, confirmNewPin, setNewPinStep, isOpening, isSuccess, isStepTransitioning, currentPin, isLocked, coverMode]);

  return (
    <div
      style={{ perspective: '2000px' }}
      className="relative max-w-sm w-full mx-auto my-4 sm:my-8 select-none font-sans"
      dir="ltr"
    >
      {/* 3D Scene Container with preserve-3d */}
      <div
        className="relative w-full rounded-[36px]"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* The Inside Pages (Bottom layer revealed smoothly when cover flips open) */}
        <div
          className="absolute inset-0 rounded-[36px] bg-[#fffdfa] border-4 border-pink-100 shadow-xl p-6 sm:p-8 flex flex-col justify-between overflow-hidden pointer-events-none select-none"
          style={{ zIndex: 1 }}
        >
          {/* Notebook ruling lines */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_27px,#fce7f3_28px)] bg-[size:100%_28px] opacity-40 pointer-events-none mt-14" />

          {/* Silk bookmark ribbon */}
          <div className="absolute top-0 right-10 w-4 h-16 bg-gradient-to-b from-rose-400 to-pink-500 shadow-md rounded-b-xs" />

          {/* Golden coil binding on left edge */}
          <div className="absolute -left-2 top-8 bottom-8 flex flex-col justify-between z-20 pointer-events-none">
            {Array.from({ length: 18 }).map((_, i) => (
              <div
                key={i}
                className="w-5 h-3 rounded-full bg-gradient-to-r from-amber-300 via-amber-100 to-amber-400 shadow-sm border border-amber-400/80 -translate-x-1"
              />
            ))}
          </div>

          <div className="relative z-10 text-center pt-8">
            <span className="text-3xl">🌸</span>
            <h2 className="text-xl font-serif font-bold text-pink-950 mt-2">
              {userDisplayName || 'My Planner'}
            </h2>
            <p className="text-xs font-script text-pink-600 mt-1 italic text-base">
              Opening your personal pages...
            </p>
          </div>

          <div className="relative z-10 text-center pb-3">
            <div className="w-12 h-0.5 bg-pink-200 mx-auto mb-2" />
            <p className="text-[11px] text-pink-900/70 font-medium">
              ✨ Welcome back to your private journal
            </p>
          </div>
        </div>

        {/* The Front Cover (Top layer hinged on left spine that flips -175 degrees) */}
        <div
          style={{
            transformOrigin: 'left center', // Hinged on the left spine exactly like physical book
            transform: isOpening ? 'rotateY(-175deg)' : 'rotateY(0deg)',
            transformStyle: 'preserve-3d',
            transition: 'transform 1.1s cubic-bezier(0.645, 0.045, 0.355, 1)',
            backfaceVisibility: 'hidden',
            zIndex: 10,
          }}
          className="relative rounded-[36px] p-5 sm:p-7 bg-gradient-to-br from-[#fde8ef] via-[#fcd5e2] to-[#f9bcd0] shadow-2xl border-4 border-white/80 ring-1 ring-pink-300/60 overflow-hidden"
        >
          {/* Spine shadow on left edge to add depth */}
          <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-black/20 via-black/5 to-transparent pointer-events-none z-30 rounded-l-[36px]" />

          {/* Subtle decorative flowers floating in background */}
          <div className="absolute top-4 right-4 text-pink-300/60 text-2xl select-none">🌸</div>
          <div className="absolute top-6 left-6 text-pink-300/60 text-xl select-none">✨</div>
          <div className="absolute bottom-6 right-6 text-pink-300/60 text-2xl select-none">🎀</div>
          <div className="absolute bottom-8 left-8 text-pink-300/60 text-xl select-none">🌸</div>

          {/* Golden Spiral Coil Binding */}
          <div className="absolute -left-2 top-8 bottom-8 flex flex-col justify-between z-20 pointer-events-none">
            {Array.from({ length: 18 }).map((_, i) => (
              <div
                key={i}
                className="w-5 h-3 rounded-full bg-gradient-to-r from-amber-300 via-amber-100 to-amber-400 shadow-sm border border-amber-400/80 -translate-x-1"
              />
            ))}
          </div>

          {/* Central Scalloped Label */}
          <div className="relative bg-white/95 rounded-[28px] p-5 sm:p-6 shadow-md border-2 border-pink-200/90 text-center flex flex-col items-center justify-center my-1 ml-3">
            
            {/* Luxury Padlock Medallion */}
            <div
              className={`relative mb-2 ${!isLocked ? 'cursor-pointer hover:scale-105 active:scale-95 transition-transform' : ''}`}
              onClick={!isLocked ? triggerBookOpen : undefined}
              title={!isLocked ? 'Click to open diary 📖' : undefined}
            >
              <div
                className={`w-13 h-13 rounded-full flex items-center justify-center shadow-md transition-all duration-300 ${
                  isSuccess
                    ? 'bg-emerald-500 text-white shadow-emerald-300/50 scale-110'
                    : error
                    ? 'bg-rose-500 text-white shadow-rose-300/50 animate-shake'
                    : coverMode === 'recover'
                    ? 'bg-gradient-to-tr from-pink-400 via-rose-300 to-pink-500 text-white ring-4 ring-pink-100'
                    : 'bg-gradient-to-tr from-amber-400 via-amber-300 to-amber-500 text-white ring-4 ring-amber-100'
                }`}
              >
                {isSuccess ? (
                  <Unlock className="w-6 h-6 animate-pulse" />
                ) : coverMode === 'recover' || coverMode === 'setNewPin' ? (
                  <KeyRound className="w-6 h-6" />
                ) : (
                  <Lock className="w-6 h-6" />
                )}
              </div>
              <span className="absolute -top-1 -right-1 text-xs">✨</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-serif font-bold text-pink-950 tracking-tight mb-2">
              {userDisplayName || 'My Planner'}
            </h1>

            <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-pink-400 to-transparent my-1" />

            {/* COMBINATION DIARY LOCK / RECOVERY */}
            {coverMode === 'keypad' && (
              <div className="w-full max-w-[240px] flex flex-col items-center mt-2">
                {/* 4 Lock Tumblers (Digit Display) */}
                <div className="flex justify-center gap-3 mb-4">
                  {[0, 1, 2, 3].map((idx) => {
                    const hasDigit = pinInput.length > idx;
                    const isCurrent = pinInput.length === idx;
                    return (
                      <div
                        key={idx}
                        className={`w-9 h-11 rounded-xl flex items-center justify-center font-serif text-base font-bold transition-all duration-200 border ${
                          error
                            ? 'bg-rose-50 border-rose-400 text-rose-600 scale-105 animate-shake'
                            : isSuccess
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-600 scale-110 shadow-sm'
                            : hasDigit
                            ? 'bg-pink-100/90 border-pink-400 text-pink-700 shadow-2xs scale-105'
                            : isCurrent
                            ? 'bg-white border-pink-300 ring-2 ring-pink-300/50 shadow-xs'
                            : 'bg-white/70 border-pink-200 text-pink-300'
                        }`}
                      >
                        {hasDigit ? (
                          <span className="text-pink-600 font-serif leading-none select-none">
                            ✦
                          </span>
                        ) : (
                          <span className="text-pink-300/60 text-xs font-mono leading-none select-none">
                            •
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Unified Keypad Panel */}
                <div className="w-full rounded-2xl bg-white/95 border border-pink-200/90 p-2 shadow-xs grid grid-cols-3 gap-1.5">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigit(digit)}
                      className="h-10 rounded-xl bg-pink-50/50 hover:bg-pink-100 active:bg-pink-200 text-pink-950 font-serif font-semibold text-sm transition-all duration-150 flex items-center justify-center shadow-2xs border border-pink-100/80 hover:border-pink-300 active:scale-95 cursor-pointer"
                    >
                      {digit}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={openRecoveryMode}
                    title="Forgot PIN?"
                    className="h-10 rounded-xl bg-pink-50/40 hover:bg-pink-100 active:bg-pink-200 text-pink-700 font-serif text-[11px] font-medium transition-all active:scale-95 flex items-center justify-center gap-1 border border-pink-100/80 hover:border-pink-300 cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3 shrink-0" />
                    <span>Forgot?</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    className="h-10 rounded-xl bg-pink-50/50 hover:bg-pink-100 active:bg-pink-200 text-pink-950 font-serif font-semibold text-sm transition-all duration-150 flex items-center justify-center shadow-2xs border border-pink-100/80 hover:border-pink-300 active:scale-95 cursor-pointer"
                  >
                    0
                  </button>

                  <button
                    type="button"
                    onClick={handleDelete}
                    className="h-10 rounded-xl bg-rose-50/70 hover:bg-rose-100 active:bg-rose-200 text-rose-700 transition-all active:scale-95 flex items-center justify-center border border-rose-200/60 cursor-pointer"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {coverMode === 'recover' && (
              <div className="w-full max-w-[240px] mt-3 space-y-3 text-center">
                <p className="text-xs font-serif italic text-pink-600/85">
                  Personal Security Question
                </p>

                {!hasSecurityQuestion ? (
                  <div className="py-2 text-xs text-pink-900/85 leading-relaxed space-y-1.5">
                    <p className="font-serif font-semibold text-pink-950">
                      No security question saved yet.
                    </p>
                    <p className="text-[11px] text-pink-800/75">
                      Unlock your planner and set your PIN with a personal question inside Settings.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleVerifyRecovery} className="space-y-3">
                    <p
                      dir="auto"
                      className="font-serif font-semibold text-sm text-pink-950 leading-snug px-1"
                    >
                      {recoveryQuestion}
                    </p>

                    <input
                      type="text"
                      dir="auto"
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      placeholder="Write your secret answer..."
                      className="w-full px-3.5 py-2.5 text-xs text-center rounded-xl border border-pink-200 bg-pink-50/25 text-pink-950 placeholder:text-pink-300 focus:bg-white focus:border-pink-400 focus:outline-none transition"
                      autoFocus
                    />

                    {recoveryError && (
                      <p className="text-[11px] font-medium text-rose-600">{recoveryError}</p>
                    )}

                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white font-serif text-xs font-semibold transition shadow-xs cursor-pointer"
                    >
                      Continue
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCoverMode('keypad');
                    setRecoveryError(null);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-serif font-medium text-pink-600/80 hover:text-pink-950 transition cursor-pointer pt-0.5"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Back to Lock</span>
                </button>
              </div>
            )}

            {coverMode === 'setNewPin' && (
              <div className="w-full max-w-[240px] flex flex-col items-center mt-2">
                <p className="font-serif text-xs font-medium text-pink-800/90 mb-2.5">
                  {setNewPinStep === 'enter'
                    ? 'Choose your new 4-digit code'
                    : 'Repeat your new code'}
                </p>

                {/* 4 Signature Lock Tumblers */}
                {(() => {
                  const activeDigits = setNewPinStep === 'enter' ? newPin : confirmNewPin;
                  return (
                    <div className="flex justify-center gap-3 mb-3.5">
                      {[0, 1, 2, 3].map((idx) => {
                        const hasDigit = activeDigits.length > idx;
                        const isCurrent = activeDigits.length === idx;
                        return (
                          <div
                            key={idx}
                            className={`w-9 h-11 rounded-xl flex items-center justify-center font-serif text-base font-bold transition-all duration-200 border ${
                              error
                                ? 'bg-rose-50 border-rose-400 text-rose-600 scale-105 animate-shake'
                                : isSuccess
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-600 scale-110 shadow-sm'
                                : hasDigit
                                ? 'bg-pink-100/90 border-pink-400 text-pink-700 shadow-2xs scale-105'
                                : isCurrent
                                ? 'bg-white border-pink-300 ring-2 ring-pink-300/50 shadow-xs'
                                : 'bg-white/70 border-pink-200 text-pink-300'
                            }`}
                          >
                            {hasDigit ? (
                              <span className="text-pink-600 font-serif leading-none select-none">
                                ✦
                              </span>
                            ) : (
                              <span className="text-pink-300/60 text-xs font-mono leading-none select-none">
                                •
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {recoveryError && (
                  <p className="text-[11px] font-medium text-rose-600 mb-2">{recoveryError}</p>
                )}

                {/* Unified Signature Keypad Panel */}
                <div className="w-full rounded-2xl bg-white/95 border border-pink-200/90 p-2 shadow-xs grid grid-cols-3 gap-1.5">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleDigit(digit)}
                      className="h-10 rounded-xl bg-pink-50/50 hover:bg-pink-100 active:bg-pink-200 text-pink-950 font-serif font-semibold text-sm transition-all duration-150 flex items-center justify-center shadow-2xs border border-pink-100/80 hover:border-pink-300 active:scale-95 cursor-pointer"
                    >
                      {digit}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      setError(false);
                      setRecoveryError(null);
                      if (setNewPinStep === 'confirm') {
                        setSetNewPinStep('enter');
                        setNewPin('');
                        setConfirmNewPin('');
                      } else {
                        setCoverMode('keypad');
                      }
                    }}
                    title={setNewPinStep === 'confirm' ? 'Start over' : 'Back'}
                    className="h-10 rounded-xl bg-pink-50/40 hover:bg-pink-100 active:bg-pink-200 text-pink-700 font-serif text-[11px] font-medium transition-all active:scale-95 flex items-center justify-center gap-1 border border-pink-100/80 hover:border-pink-300 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3 shrink-0" />
                    <span>{setNewPinStep === 'confirm' ? 'Reset' : 'Back'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDigit('0')}
                    className="h-10 rounded-xl bg-pink-50/50 hover:bg-pink-100 active:bg-pink-200 text-pink-950 font-serif font-semibold text-sm transition-all duration-150 flex items-center justify-center shadow-2xs border border-pink-100/80 hover:border-pink-300 active:scale-95 cursor-pointer"
                  >
                    0
                  </button>

                  <button
                    type="button"
                    onClick={handleDelete}
                    className="h-10 rounded-xl bg-rose-50/70 hover:bg-rose-100 active:bg-rose-200 text-rose-700 transition-all active:scale-95 flex items-center justify-center border border-rose-200/60 cursor-pointer"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom subtle quote */}
          <div className="text-center mt-3 text-[11px] text-pink-800/70 font-medium">
            🌸 100% Private • Stored securely on your device
          </div>
        </div>
      </div>
    </div>
  );
};
