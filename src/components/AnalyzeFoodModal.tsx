import React, { useState, useRef } from 'react';
import {
  X,
  Upload,
  Camera,
  Sparkles,
  AlertCircle,
  Plus,
  Trash2,
  CheckCircle,
  Utensils,
  Flame,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  matchFoodInDatabase,
  calculateNutrientsForPortion,
} from '../data/nutritionDatabase';

interface DetectedFoodItem {
  name: string;
  portion: string;
  portionGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  estimatedCost: number;
  confidence?: 'High' | 'Medium' | 'Low' | string;
  estimateNote?: string;
  alternativeOptions?: string[];
  matchedDatabaseItem?: string;
  nutritionSource?: string;
  isDatabaseVerified?: boolean;
}

export const AnalyzeFoodModal: React.FC = () => {
  const { isAnalyzeFoodModalOpen, setIsAnalyzeFoodModalOpen, saveTodayLog, todayLog, currency } = useApp();

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedMimeType, setSelectedMimeType] = useState<string>('image/jpeg');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [hasAnalyzed, setHasAnalyzed] = useState<boolean>(false);
  const [isFoodDetected, setIsFoodDetected] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [detectedItems, setDetectedItems] = useState<DetectedFoodItem[]>([]);
  const [notes, setNotes] = useState<string>('');
  const [disclaimer, setDisclaimer] = useState<string>('');
  const [dataSource, setDataSource] = useState<string>('');
  const [mealTarget, setMealTarget] = useState<string>('Lunch');
  const [isSuccessAdded, setIsSuccessAdded] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isAnalyzeFoodModalOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value so selecting another file or the same file again triggers change
    e.target.value = '';

    // CRITICAL: Read actual image pixels into an offscreen Canvas.
    // This decodes the raw image pixels and eliminates all EXIF headers, IPTC tags,
    // camera metadata, original file paths, and filename strings completely.
    const reader = new FileReader();
    reader.onload = () => {
      const dataUri = reader.result as string;
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.naturalWidth || img.width;
          let height = img.naturalHeight || img.height;
          // Scale to crisp resolution suitable for vision AI (max 1280px)
          const maxDim = 1280;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            // Draw pure background and raster pixels
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            // Re-encode from raw raster pixel buffer to clean JPEG (zero EXIF, zero filename metadata)
            const cleanPixelDataUrl = canvas.toDataURL('image/jpeg', 0.92);
            setSelectedImage(cleanPixelDataUrl);
            setSelectedMimeType('image/jpeg');
          } else {
            setSelectedImage(dataUri);
            setSelectedMimeType('image/jpeg');
          }
        } catch {
          setSelectedImage(dataUri);
          setSelectedMimeType('image/jpeg');
        }
        setErrorMsg(null);
        setDetectedItems([]);
        setNotes('');
        setHasAnalyzed(false);
        setIsFoodDetected(true);
      };
      img.onerror = () => {
        setSelectedImage(dataUri);
        setSelectedMimeType('image/jpeg');
        setErrorMsg(null);
        setDetectedItems([]);
        setNotes('');
        setHasAnalyzed(false);
        setIsFoodDetected(true);
      };
      img.src = dataUri;
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async () => {
    if (isAnalyzing || !selectedImage) return;
    setIsAnalyzing(true);
    setErrorMsg(null);
    setHasAnalyzed(false);
    // Clear previous results to prevent showing stale or incorrect data
    setDetectedItems([]);
    setNotes('');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    try {
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: selectedImage,
          mimeType: selectedMimeType,
        }),
      });

      clearTimeout(timeoutId);

      // 1. Inspect Content-Type header and read body safely
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const rawText = await res.text();

      // 2. Detect HTML responses (e.g., Nginx warmup.html, gateway proxies, or server error pages)
      const isHtmlResponse =
        contentType.includes('text/html') ||
        rawText.trim().startsWith('<') ||
        rawText.toLowerCase().includes('<!doctype') ||
        rawText.toLowerCase().includes('<html');

      if (isHtmlResponse) {
        throw new Error('Food analysis is temporarily unavailable. Your photo is saved. Please try again shortly.');
      }

      // 3. Safely parse JSON without throwing unhandled syntax errors
      let data: any = null;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('Food analysis is temporarily unavailable. Your photo is saved. Please try again shortly.');
      }

      // 4. Handle non-200 HTTP status codes with clear, user-friendly messages
      if (!res.ok) {
        let errorText = 'Food analysis is temporarily unavailable. Your photo is saved. Please try again shortly.';
        if (res.status === 413) {
          errorText = 'The uploaded photo is too large. Please select a smaller photo or take a new picture.';
        } else if (res.status === 401 || res.status === 403) {
          errorText = 'AI vision authorization error. Please check your API key in Settings > Secrets.';
        } else if (res.status === 404) {
          errorText = 'Food recognition service endpoint not found. Please try again.';
        } else if (res.status === 429) {
          errorText = 'AI vision service is experiencing high demand. Your photo is saved. Please retry in a moment.';
        } else if (data?.error) {
          errorText = data.error;
        }
        throw new Error(errorText);
      }

      // 5. Handle structured application response
      if (data.isTemporaryUnavailable) {
        throw new Error(data.error || 'Food analysis is temporarily unavailable. Your photo is saved. Please try again shortly.');
      }

      setHasAnalyzed(true);
      setIsFoodDetected(data.isFoodDetected !== false);

      const rawList = Array.isArray(data.detectedFoods) ? data.detectedFoods : [];
      setDetectedItems(
        rawList.map((f: any) => ({
          name: f.name || 'Identified Food Item',
          portion: f.portion || '1 serving',
          portionGrams: Number(f.portionGrams) || 100,
          calories: Number(f.calories) || 0,
          protein: Number(f.protein) || 0,
          carbs: Number(f.carbs) || 0,
          fat: Number(f.fat) || 0,
          fiber: Number(f.fiber) || 0,
          estimatedCost: Number(f.estimatedCost) || 0,
          matchedDatabaseItem: f.matchedDatabaseItem,
          confidence: f.confidence,
          estimateNote: f.estimateNote || (f.isDatabaseVerified ? `${f.nutritionSource} (portion estimated)` : 'Estimated from comparable food'),
          alternativeOptions: Array.isArray(f.alternativeOptions) ? f.alternativeOptions : [],
          nutritionSource: f.nutritionSource,
          isDatabaseVerified: f.isDatabaseVerified,
        }))
      );
      setNotes(data.notes || '');
      setDisclaimer(data.disclaimer || '');
      setDataSource(data.dataSource || '');
    } catch (err: any) {
      clearTimeout(timeoutId);
      // Clean, user-friendly message without raw API error JSON, stack traces, or technical error messages
      const isAbort = err?.name === 'AbortError';
      const msg = isAbort
        ? 'Food analysis is taking longer than usual. Your photo is saved. Please try again.'
        : (err?.message || 'Food analysis is temporarily unavailable. Your photo is saved. Please try again shortly.');
      setErrorMsg(msg);
      setHasAnalyzed(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const updateItem = (index: number, field: keyof DetectedFoodItem, value: any) => {
    setDetectedItems((prev) => {
      const copy = [...prev];
      const current = { ...copy[index], [field]: value };

      if (field === 'name') {
        current.name = value;
        const matched = matchFoodInDatabase(value);
        if (matched) {
          const grams = current.portionGrams || 100;
          const scaled = calculateNutrientsForPortion(matched, grams);
          current.calories = scaled.calories;
          current.protein = scaled.protein;
          current.carbs = scaled.carbs;
          current.fat = scaled.fat;
          current.fiber = scaled.fiber;
          current.estimatedCost = scaled.estimatedCost;
          current.matchedDatabaseItem = matched.name;
          current.nutritionSource = scaled.source;
          current.isDatabaseVerified = true;
          current.confidence = matched.isVariableDish ? 'Medium' : 'High';
          current.estimateNote = matched.isVariableDish
            ? 'Estimated — recipe/portion may vary'
            : 'Verified Database';
        } else {
          current.matchedDatabaseItem = undefined;
          current.isDatabaseVerified = false;
          current.confidence = 'Low';
          current.estimateNote = 'Estimated — recipe/portion may vary';
        }
      }

      // Portion weight change: calculate mathematically from canonical database
      if (field === 'portionGrams') {
        const newGrams = Math.max(1, Number(value) || 100);
        current.portionGrams = newGrams;
        const matched = current.matchedDatabaseItem
          ? matchFoodInDatabase(current.matchedDatabaseItem)
          : matchFoodInDatabase(current.name);

        if (matched) {
          // Rule 3: (nutrient per 100g * portion weight) / 100
          const scaled = calculateNutrientsForPortion(matched, newGrams);
          current.calories = scaled.calories;
          current.protein = scaled.protein;
          current.carbs = scaled.carbs;
          current.fat = scaled.fat;
          current.fiber = scaled.fiber;
          current.estimatedCost = scaled.estimatedCost;
          current.matchedDatabaseItem = matched.name;
          current.nutritionSource = scaled.source;
          current.isDatabaseVerified = true;
          current.confidence = matched.isVariableDish ? 'Medium' : 'High';
          current.estimateNote = matched.isVariableDish
            ? 'Estimated — recipe/portion may vary'
            : 'Verified Database';
        } else if (copy[index].portionGrams && copy[index].portionGrams > 0) {
          const ratio = newGrams / copy[index].portionGrams;
          current.calories = Math.round(current.calories * ratio);
          current.protein = Number((current.protein * ratio).toFixed(1));
          current.carbs = Number((current.carbs * ratio).toFixed(1));
          current.fat = Number((current.fat * ratio).toFixed(1));
          current.fiber = Number((current.fiber * ratio).toFixed(1));
          current.estimatedCost = Math.round(current.estimatedCost * ratio);
        }
      }

      copy[index] = current;
      return copy;
    });
  };

  const removeItem = (index: number) => {
    setDetectedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const addItem = () => {
    setDetectedItems((prev) => [
      ...prev,
      {
        name: 'Whole Wheat Roti / Chapati',
        portion: '1 roti (~35g edible portion, estimated)',
        portionGrams: 35,
        calories: 91,
        protein: 3.2,
        carbs: 18.2,
        fat: 0.5,
        fiber: 1.6,
        estimatedCost: 4,
        confidence: 'high',
        matchedDatabaseItem: 'Whole Wheat Roti / Chapati',
        nutritionSource: 'ICMR-NIN IFCT 2017 (Code A001)',
        estimateNote: 'ICMR-NIN IFCT 2017 (Code A001)',
        isDatabaseVerified: true,
      },
    ]);
  };

  const totalCalories = detectedItems.reduce((acc, i) => acc + (Number(i.calories) || 0), 0);
  const totalProtein = Number(detectedItems.reduce((acc, i) => acc + (Number(i.protein) || 0), 0).toFixed(1));
  const totalCarbs = Number(detectedItems.reduce((acc, i) => acc + (Number(i.carbs) || 0), 0).toFixed(1));
  const totalFat = Number(detectedItems.reduce((acc, i) => acc + (Number(i.fat) || 0), 0).toFixed(1));
  const totalFiber = Number(detectedItems.reduce((acc, i) => acc + (Number(i.fiber) || 0), 0).toFixed(1));
  const totalCost = detectedItems.reduce((acc, i) => acc + (Number(i.estimatedCost) || 0), 0);

  const handleAddToTodayLog = async () => {
    const updatedCalories = (todayLog.caloriesConsumed || 0) + totalCalories;
    const updatedProtein = Number(((todayLog.proteinConsumed || 0) + totalProtein).toFixed(1));
    const updatedCost = (todayLog.foodSpent || 0) + totalCost;

    await saveTodayLog({
      caloriesConsumed: updatedCalories,
      proteinConsumed: updatedProtein,
      foodSpent: updatedCost,
      notes:
        (todayLog.notes ? todayLog.notes + ' | ' : '') +
        `Analyzed ${mealTarget}: ${detectedItems.map((i) => `${i.name} (${i.portion})`).join(', ')}`,
    });

    setIsSuccessAdded(true);
    setTimeout(() => {
      setIsSuccessAdded(false);
      setIsAnalyzeFoodModalOpen(false);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in text-white selection-red">
      <div className="relative w-full max-w-2xl bg-zinc-950 rounded-3xl shadow-2xl border border-zinc-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-black/90 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#ef233c]/15 border border-[#ef233c]/30 text-[#ef233c] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-base leading-tight text-white font-manrope">Analyze Food (AI Vision)</h3>
              <p className="text-[11px] text-zinc-400">Audited portion-based nutrition · ICMR-NIN &amp; USDA FoodData Central</p>
            </div>
          </div>
          <button
            onClick={() => setIsAnalyzeFoodModalOpen(false)}
            aria-label="Close Analyze Food modal"
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/5 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-sm text-zinc-300">
          {/* Notice Banner */}
          <div className="p-3.5 bg-[#0a1329] rounded-2xl border border-[#1b2b54] text-blue-100/90 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#ef233c] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-white">Audited Scientific Nutrition:</span> Values are calculated from verified food composition tables based on recognized portions. Mixed dishes, curries, chutneys, and beverages vary by preparation (oil/sugar) — please review and confirm.
            </div>
          </div>

          {/* Upload Area */}
          {!selectedImage ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-zinc-800 hover:border-[#ef233c]/60 bg-black/60 hover:bg-zinc-900/60 rounded-2xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#ef233c]/15 border border-[#ef233c]/30 flex items-center justify-center text-[#ef233c] shadow-sm">
                <Camera className="w-7 h-7" />
              </div>
              <div>
                <p className="font-bold text-white text-sm font-manrope">Upload Food Photo or Snap with Camera</p>
                <p className="text-xs text-zinc-400 mt-0.5 font-light">Supports JPG, PNG, WEBP (plate of food, curry, roti, salad, beverage, etc.)</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative rounded-2xl overflow-hidden max-h-56 bg-black border border-zinc-800 flex items-center justify-center">
                <img
                  src={selectedImage}
                  alt="Meal Preview"
                  className="w-full h-56 object-cover"
                />
                <button
                  onClick={() => {
                    setSelectedImage(null);
                    setDetectedItems([]);
                  }}
                  className="absolute top-3 right-3 px-3 py-1.5 bg-black/85 hover:bg-black text-white text-xs font-bold rounded-xl border border-zinc-700 backdrop-blur-sm transition"
                >
                  Change Photo
                </button>
              </div>

              {/* During Scanning: show simple status "Analyzing your food…" */}
              {isAnalyzing && (
                <div className="w-full py-4 px-4 bg-[#ef233c]/10 border border-[#ef233c]/30 rounded-2xl flex items-center justify-center gap-2.5 font-manrope">
                  <Loader2 className="w-4 h-4 animate-spin text-[#ef233c] shrink-0" />
                  <span className="font-bold text-sm text-white">Analyzing your food…</span>
                </div>
              )}

              {/* Initial Action: Analyze Food Now button */}
              {detectedItems.length === 0 && !hasAnalyzed && !isAnalyzing && !errorMsg && (
                <button
                  type="button"
                  onClick={analyzeImage}
                  disabled={isAnalyzing}
                  className="w-full py-3.5 bg-[#ef233c] hover:bg-red-700 disabled:opacity-60 text-white font-extrabold rounded-xl text-sm shadow-lg shadow-red-600/30 transition flex items-center justify-center gap-2 font-manrope cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>Analyze Food Now</span>
                </button>
              )}

              {/* Error or Temporary Unavailability: preserved image with Retry button */}
              {errorMsg && !isAnalyzing && (
                <div className="p-4 bg-amber-950/30 border border-amber-500/30 rounded-2xl space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-white text-sm font-manrope">Notice</h4>
                      <p className="text-xs text-amber-200/90 mt-0.5 leading-relaxed">
                        {errorMsg}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={analyzeImage}
                      disabled={isAnalyzing}
                      className="px-4 py-2 bg-[#ef233c] hover:bg-red-700 disabled:opacity-50 text-white font-extrabold rounded-xl text-xs transition flex items-center gap-1.5 shadow-md shadow-red-600/30 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                    <button
                      type="button"
                      onClick={addItem}
                      className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-bold rounded-xl text-xs transition border border-zinc-700 cursor-pointer"
                    >
                      + Add Food Manually
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 bg-black hover:bg-zinc-900 text-zinc-300 font-medium rounded-xl text-xs transition border border-zinc-800 cursor-pointer"
                    >
                      Change Photo
                    </button>
                  </div>
                </div>
              )}

              {detectedItems.length === 0 && hasAnalyzed && !isFoodDetected && !errorMsg && !isAnalyzing && (
                <div className="p-5 bg-black/60 rounded-2xl border border-zinc-800 text-center space-y-3">
                  <div className="w-10 h-10 mx-auto rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/25 flex items-center justify-center">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-white text-sm font-manrope">No Food Detected in Image</h4>
                    <p className="text-xs text-zinc-400 mt-1 max-w-md mx-auto">
                      {notes || 'The vision AI could not detect recognizable food or drinks in this picture. Please take a clear, well-lit photo of your meal or plate.'}
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-bold rounded-xl text-xs transition border border-zinc-700"
                    >
                      Try Another Photo
                    </button>
                    <button
                      type="button"
                      onClick={addItem}
                      className="px-4 py-2 bg-[#ef233c] hover:bg-red-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-red-600/30 transition font-manrope"
                    >
                      + Add Food Manually
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Results Table (Editable) */}
          {detectedItems.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-extrabold text-white text-sm font-manrope">Detected Food Items &amp; Portions</h4>
                  <p className="text-[11px] text-zinc-400">Nutrients calculated according to portion size. Adjust grams or values anytime.</p>
                </div>
                <button
                  type="button"
                  onClick={addItem}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#ef233c] bg-[#ef233c]/10 hover:bg-[#ef233c]/20 rounded-xl border border-[#ef233c]/30 transition whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Item</span>
                </button>
              </div>

              <div className="space-y-3">
                {detectedItems.map((item, index) => {
                  return (
                    <div
                      key={index}
                      className={`p-4 bg-black/60 rounded-2xl border space-y-3 text-xs transition ${
                        item.confidence === 'uncertain' || item.name.toLowerCase().includes('uncertain')
                          ? 'border-amber-500/45 bg-amber-950/15'
                          : 'border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      {/* Top Row: Food Name, Portion Description, Portion Weight (g) */}
                      <div className="flex flex-col gap-2">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <div className="sm:col-span-6">
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block">
                                Food Name
                              </label>
                              {item.name.toLowerCase().includes('uncertain') && (
                                <span className="text-[10px] text-amber-300 font-semibold">
                                  Select or type food below
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => updateItem(index, 'name', e.target.value)}
                              className={`w-full px-3 py-2 bg-zinc-950 border rounded-xl font-bold text-xs focus:ring-1 focus:ring-[#ef233c] ${
                                item.name.toLowerCase().includes('uncertain')
                                  ? 'border-amber-500/60 text-amber-200'
                                  : 'border-zinc-800 text-white'
                              }`}
                              placeholder="e.g. Roasted Chicken"
                            />
                            {/* Alternative Options if ambiguous */}
                            {item.alternativeOptions && item.alternativeOptions.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                <span className="text-[10px] text-zinc-400">Possible options:</span>
                                {item.alternativeOptions.map((alt) => (
                                  <button
                                    key={alt}
                                    type="button"
                                    onClick={() => updateItem(index, 'name', alt)}
                                    className={`px-2 py-0.5 text-[10px] rounded-lg border transition ${
                                      item.name.toLowerCase() === alt.toLowerCase()
                                        ? 'bg-[#ef233c]/15 text-[#ef233c] border-[#ef233c]/40 font-bold'
                                        : 'bg-zinc-950 hover:bg-zinc-900 text-zinc-300 border-zinc-800'
                                    }`}
                                  >
                                    {alt}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="sm:col-span-4">
                            <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block mb-1">
                              Estimated Portion
                            </label>
                            <input
                              type="text"
                              value={item.portion}
                              onChange={(e) => updateItem(index, 'portion', e.target.value)}
                              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 text-zinc-200 rounded-xl text-xs focus:ring-1 focus:ring-[#ef233c]"
                              placeholder="e.g. 1 portion (~150g, estimated)"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="text-[10px] text-[#ef233c] font-bold uppercase tracking-wider block mb-1">
                              Portion (g)
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={item.portionGrams}
                              onChange={(e) => updateItem(index, 'portionGrams', parseInt(e.target.value, 10) || 100)}
                              className="w-full px-3 py-2 bg-zinc-950 border border-[#ef233c]/40 rounded-xl text-white font-black text-xs font-mono tabular-nums focus:ring-1 focus:ring-[#ef233c]"
                              title="Changing portion weight recalculates calories and macros automatically from the database"
                            />
                          </div>
                        </div>

                        {/* Unboxed Source Transparency & Confidence */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 pt-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={item.isDatabaseVerified && item.estimateNote === 'Verified Database' ? 'text-emerald-400 font-medium' : 'text-zinc-300'}>
                              {item.estimateNote || (item.isDatabaseVerified ? 'Verified Database' : 'Estimated — recipe/portion may vary')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold ${
                                (item.confidence || '').toLowerCase() === 'high'
                                  ? 'text-emerald-400'
                                  : (item.confidence || '').toLowerCase() === 'medium'
                                  ? 'text-amber-300'
                                  : 'text-zinc-400'
                              }`}
                            >
                              Confidence: {item.confidence ? item.confidence.charAt(0).toUpperCase() + item.confidence.slice(1).toLowerCase() : 'Medium'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="p-1.5 text-zinc-500 hover:text-rose-400 rounded-lg hover:bg-white/5 transition ml-auto"
                            title="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Nutrient Fields Grid: Calories, Protein, Carbs, Fat, Fiber */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2.5 border-t border-zinc-800">
                        <div className="bg-zinc-950 p-2 rounded-xl border border-zinc-800">
                          <label className="text-[9px] text-zinc-400 font-bold block leading-none mb-1 uppercase font-mono">
                            Calories
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              value={item.calories}
                              onChange={(e) => updateItem(index, 'calories', parseInt(e.target.value, 10) || 0)}
                              className="w-full bg-transparent font-black text-white text-xs text-right font-mono tabular-nums focus:outline-none"
                            />
                            <span className="text-[10px] text-zinc-400">kcal</span>
                          </div>
                        </div>

                        <div className="bg-zinc-950 p-2 rounded-xl border border-zinc-800">
                          <label className="text-[9px] text-emerald-400 font-bold block leading-none mb-1 uppercase font-mono">
                            Protein
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={item.protein}
                              onChange={(e) => updateItem(index, 'protein', parseFloat(e.target.value) || 0)}
                              className="w-full bg-transparent font-black text-emerald-400 text-xs text-right font-mono tabular-nums focus:outline-none"
                            />
                            <span className="text-[10px] text-zinc-400">g</span>
                          </div>
                        </div>

                        <div className="bg-zinc-950 p-2 rounded-xl border border-zinc-800">
                          <label className="text-[9px] text-zinc-300 font-bold block leading-none mb-1 uppercase font-mono">
                            Carbs
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={item.carbs}
                              onChange={(e) => updateItem(index, 'carbs', parseFloat(e.target.value) || 0)}
                              className="w-full bg-transparent font-black text-zinc-200 text-xs text-right font-mono tabular-nums focus:outline-none"
                            />
                            <span className="text-[10px] text-zinc-400">g</span>
                          </div>
                        </div>

                        <div className="bg-zinc-950 p-2 rounded-xl border border-zinc-800">
                          <label className="text-[9px] text-zinc-400 font-bold block leading-none mb-1 uppercase font-mono">
                            Fat
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={item.fat}
                              onChange={(e) => updateItem(index, 'fat', parseFloat(e.target.value) || 0)}
                              className="w-full bg-transparent font-black text-zinc-200 text-xs text-right font-mono tabular-nums focus:outline-none"
                            />
                            <span className="text-[10px] text-zinc-400">g</span>
                          </div>
                        </div>

                        <div className="bg-zinc-950 p-2 rounded-xl border border-zinc-800">
                          <label className="text-[9px] text-sky-400 font-bold block leading-none mb-1 uppercase font-mono">
                            Fiber
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={item.fiber}
                              onChange={(e) => updateItem(index, 'fiber', parseFloat(e.target.value) || 0)}
                              className="w-full bg-transparent font-black text-sky-400 text-xs text-right font-mono tabular-nums focus:outline-none"
                            />
                            <span className="text-[10px] text-zinc-400">g</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Nutritionist Insights / Notes Box */}
              {notes && (
                <div className="p-3.5 bg-[#070d1e] rounded-2xl border border-[#1b2b54] text-blue-100/90 text-xs flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#ef233c] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-extrabold text-white font-manrope">Nutritional Analysis: </span>
                    <span>{notes}</span>
                  </div>
                </div>
              )}

              {/* Total Nutrition Strip */}
              <div className="p-4 bg-black/80 rounded-2xl border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-extrabold text-white text-sm block font-manrope">Calculated Meal Total</span>
                  <span className="text-[11px] text-zinc-400 block">Sum of detected food items scaled from reference portions</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <div className="text-center px-2.5 py-1.5 bg-zinc-950 rounded-xl border border-zinc-800">
                    <span className="block font-black text-white text-sm font-mono tabular-nums">{totalCalories}</span>
                    <span className="text-[9px] text-zinc-400 uppercase font-mono">Calories</span>
                  </div>
                  <div className="text-center px-2.5 py-1.5 bg-zinc-950 rounded-xl border border-zinc-800">
                    <span className="block font-black text-emerald-400 text-sm font-mono tabular-nums">{totalProtein}g</span>
                    <span className="text-[9px] text-zinc-400 uppercase font-mono">Protein</span>
                  </div>
                  <div className="text-center px-2.5 py-1.5 bg-zinc-950 rounded-xl border border-zinc-800">
                    <span className="block font-black text-zinc-200 text-sm font-mono tabular-nums">{totalCarbs}g</span>
                    <span className="text-[9px] text-zinc-400 uppercase font-mono">Carbs</span>
                  </div>
                  <div className="text-center px-2.5 py-1.5 bg-zinc-950 rounded-xl border border-zinc-800">
                    <span className="block font-black text-zinc-300 text-sm font-mono tabular-nums">{totalFat}g</span>
                    <span className="text-[9px] text-zinc-400 uppercase font-mono">Fat</span>
                  </div>
                  <div className="text-center px-2.5 py-1.5 bg-zinc-950 rounded-xl border border-zinc-800">
                    <span className="block font-black text-sky-400 text-sm font-mono tabular-nums">{totalFiber}g</span>
                    <span className="text-[9px] text-zinc-400 uppercase font-mono">Fiber</span>
                  </div>
                </div>
              </div>

              {/* Target Meal & Add Action */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <label className="text-xs font-bold text-zinc-400 shrink-0 font-manrope">Log As:</label>
                  <select
                    value={mealTarget}
                    onChange={(e) => setMealTarget(e.target.value)}
                    className="w-full sm:w-auto px-3 py-2 bg-black border border-zinc-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-[#ef233c]"
                  >
                    <option value="Breakfast" className="bg-zinc-950">Breakfast</option>
                    <option value="Lunch" className="bg-zinc-950">Lunch</option>
                    <option value="Dinner" className="bg-zinc-950">Dinner</option>
                    <option value="Snack" className="bg-zinc-950">Snack / Pre-Workout</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAddToTodayLog}
                  className="w-full sm:w-auto px-5 py-2.5 bg-[#ef233c] hover:bg-red-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-red-600/30 transition flex items-center justify-center gap-1.5 active:scale-95 font-manrope"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{isSuccessAdded ? 'Added to Today!' : 'Add to Today’s Tracking'}</span>
                </button>
              </div>

              {/* Disclaimer and Reference Footer */}
              <div className="pt-2 text-[11px] text-zinc-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 border-t border-zinc-800">
                <span>{disclaimer || 'Nutritional values are referenced from ICMR-NIN & USDA food composition databases.'}</span>
                {dataSource && <span className="text-zinc-500">{dataSource}</span>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
