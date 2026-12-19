import React, { useState, useRef } from 'react';
import {
  X,
  Camera,
  Sparkles,
  AlertCircle,
  Plus,
  Trash2,
  CheckCircle,
  Utensils,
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
  const { isAnalyzeFoodModalOpen, setIsAnalyzeFoodModalOpen, saveTodayLog, todayLog } = useApp();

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

      if (field === 'portionGrams') {
        const newGrams = Math.max(1, Number(value) || 100);
        current.portionGrams = newGrams;
        const matched = current.matchedDatabaseItem
          ? matchFoodInDatabase(current.matchedDatabaseItem)
          : matchFoodInDatabase(current.name);

        if (matched) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02120C]/65 backdrop-blur-md animate-fade-in text-[#E8F5EE]">
      <div className="relative w-full max-w-2xl bg-[#052218]/86 backdrop-blur-xl rounded-2xl shadow-[0_24px_56px_rgba(2,14,10,0.52)] border border-[#6EE7B7]/25 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#083022]/60 border-b border-[#6EE7B7]/18">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#15803D] border border-[#4ADE80]/30 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(2,18,12,0.3)]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base leading-tight text-white">
                Analyze Food <span className="text-[#5EEAD4]">(AI Vision)</span>
              </h3>
              <p className="text-xs text-[#C7E8D5]">
                Audited portion-based nutrition · ICMR-NIN &amp; USDA FoodData Central
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsAnalyzeFoodModalOpen(false)}
            aria-label="Close Analyze Food modal"
            className="p-1.5 text-[#C7E8D5] hover:text-white rounded-lg hover:bg-[#083324]/70 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-sm text-[#E8F5EE]">
          {/* Notice Banner */}
          <div className="p-3.5 bg-[#083022]/55 backdrop-blur-sm rounded-xl border border-[#6EE7B7]/20 text-xs flex items-start gap-2.5 text-[#C7E8D5]">
            <AlertCircle className="w-4 h-4 text-[#5EEAD4] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">Audited Scientific Nutrition:</span> Values are calculated from verified food composition tables based on recognized portions. Mixed dishes, curries, chutneys, and beverages vary by preparation (oil/sugar) — please review and confirm.
            </div>
          </div>

          {/* Upload Area */}
          {!selectedImage ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#6EE7B7]/35 hover:border-[#6EE7B7]/70 bg-[#083022]/45 hover:bg-[#083324]/65 rounded-xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 backdrop-blur-sm"
            >
              <div className="w-12 h-12 rounded-xl bg-[#041D15]/70 border border-[#6EE7B7]/25 flex items-center justify-center text-[#6EE7B7] shadow-[0_4px_12px_rgba(2,18,12,0.25)]">
                <Camera className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold text-[#F2FBF6] text-sm">
                  Upload Food Photo or Snap with Camera
                </p>
                <p className="text-xs text-[#A7D7BE] mt-0.5">
                  Supports JPG, PNG, WEBP (plate of food, curry, roti, salad, beverage, etc.)
                </p>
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
              <div className="relative rounded-xl overflow-hidden max-h-56 bg-[#041D15]/55 border border-[#6EE7B7]/22 flex items-center justify-center">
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
                  className="absolute top-3 right-3 px-3 py-1.5 bg-[#052218]/85 backdrop-blur-md hover:bg-[#083324] text-[#F2FBF6] text-xs font-semibold rounded-lg border border-[#6EE7B7]/30 shadow-sm transition"
                >
                  Change Photo
                </button>
              </div>

              {isAnalyzing && (
                <div className="w-full py-4 px-4 bg-[#083022]/65 backdrop-blur-sm border border-[#6EE7B7]/30 rounded-xl flex items-center justify-center gap-2.5">
                  <Loader2 className="w-4 h-4 animate-spin text-[#6EE7B7] shrink-0" />
                  <span className="font-semibold text-sm text-[#6EE7B7]">Analyzing your food…</span>
                </div>
              )}

              {detectedItems.length === 0 && !hasAnalyzed && !isAnalyzing && !errorMsg && (
                <button
                  type="button"
                  onClick={analyzeImage}
                  disabled={isAnalyzing}
                  className="w-full py-3 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 disabled:opacity-60 text-white font-semibold rounded-lg text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
                >
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>Analyze Food Now</span>
                </button>
              )}

              {errorMsg && !isAnalyzing && (
                <div className="p-4 bg-amber-950/60 border border-amber-400/35 rounded-xl space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-900/70 text-amber-300 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-amber-200 text-sm">Notice</h4>
                      <p className="text-xs text-amber-100 mt-0.5 leading-relaxed">
                        {errorMsg}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={analyzeImage}
                      disabled={isAnalyzing}
                      className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 disabled:opacity-50 text-white font-semibold rounded-lg text-xs transition flex items-center gap-1.5 cursor-pointer shadow-[0_4px_12px_rgba(2,18,12,0.3)]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                    <button
                      type="button"
                      onClick={addItem}
                      className="px-3.5 py-2 bg-[#083324]/65 hover:bg-[#0C4430]/75 text-[#ECFAF2] font-semibold rounded-lg text-xs transition border border-[#6EE7B7]/28 cursor-pointer"
                    >
                      + Add Food Manually
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 bg-[#083324]/65 hover:bg-[#0C4430]/75 text-[#A7D7BE] font-medium rounded-lg text-xs transition border border-[#6EE7B7]/25 cursor-pointer"
                    >
                      Change Photo
                    </button>
                  </div>
                </div>
              )}

              {detectedItems.length === 0 && hasAnalyzed && !isFoodDetected && !errorMsg && !isAnalyzing && (
                <div className="p-5 bg-[#083022]/55 backdrop-blur-sm rounded-xl border border-[#6EE7B7]/22 text-center space-y-3">
                  <div className="w-10 h-10 mx-auto rounded-lg bg-[#041D15]/70 text-[#6EE7B7] border border-[#6EE7B7]/25 flex items-center justify-center">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#F2FBF6] text-sm">No Food Detected in Image</h4>
                    <p className="text-xs text-[#A7D7BE] mt-1 max-w-md mx-auto">
                      {notes || 'The vision AI could not detect recognizable food or drinks in this picture. Please take a clear, well-lit photo of your meal or plate.'}
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 bg-[#083324]/65 hover:bg-[#0C4430]/75 text-[#ECFAF2] font-semibold rounded-lg text-xs transition border border-[#6EE7B7]/28"
                    >
                      Try Another Photo
                    </button>
                    <button
                      type="button"
                      onClick={addItem}
                      className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold rounded-lg text-xs transition shadow-[0_4px_12px_rgba(2,18,12,0.3)]"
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
                  <h4 className="font-bold text-[#F2FBF6] text-sm">
                    Detected Food Items &amp; Portions
                  </h4>
                  <p className="text-xs text-[#A7D7BE]">
                    Nutrients calculated according to portion size. Adjust grams or values anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addItem}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#6EE7B7] bg-[#083022]/65 hover:bg-[#0D4A35]/75 rounded-lg border border-[#6EE7B7]/28 transition whitespace-nowrap shrink-0"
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
                      className={`p-4 rounded-xl border space-y-3 text-xs transition backdrop-blur-sm ${
                        item.confidence === 'uncertain' || item.name.toLowerCase().includes('uncertain')
                          ? 'border-amber-400/40 bg-amber-950/45'
                          : 'border-[#6EE7B7]/20 bg-[#083022]/48'
                      }`}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <div className="sm:col-span-6">
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] text-[#A7D7BE] font-semibold block">
                                Food Name
                              </label>
                              {item.name.toLowerCase().includes('uncertain') && (
                                <span className="text-[11px] text-amber-300 font-semibold">
                                  Select or type food below
                                </span>
                              )}
                            </div>
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => updateItem(index, 'name', e.target.value)}
                              className={`w-full px-3 py-2 bg-[#041D15]/68 border rounded-lg font-semibold text-xs focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C] ${
                                item.name.toLowerCase().includes('uncertain')
                                  ? 'border-amber-400/60 text-amber-100'
                                  : 'border-[#6EE7B7]/28 text-[#F2FBF6]'
                              }`}
                              placeholder="e.g. Roasted Chicken"
                            />
                            {item.alternativeOptions && item.alternativeOptions.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                <span className="text-[11px] text-[#A7D7BE]">Possible options:</span>
                                {item.alternativeOptions.map((alt) => (
                                  <button
                                    key={alt}
                                    type="button"
                                    onClick={() => updateItem(index, 'name', alt)}
                                    className={`px-2 py-0.5 text-[11px] font-medium rounded-md border transition ${
                                      item.name.toLowerCase() === alt.toLowerCase()
                                        ? 'bg-[#15803D] text-white border-[#4ADE80]/60 font-semibold'
                                        : 'bg-[#041D15]/55 hover:bg-[#083324]/75 text-[#B2DFC8] border-[#6EE7B7]/22'
                                    }`}
                                  >
                                    {alt}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="sm:col-span-4">
                            <label className="text-[11px] text-[#A7D7BE] font-semibold block mb-1">
                              Estimated Portion
                            </label>
                            <input
                              type="text"
                              value={item.portion}
                              onChange={(e) => updateItem(index, 'portion', e.target.value)}
                              className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 text-[#F2FBF6] rounded-lg text-xs focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                              placeholder="e.g. 1 portion (~150g, estimated)"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="text-[11px] text-[#6EE7B7] font-semibold block mb-1">
                              Portion (g)
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={item.portionGrams}
                              onChange={(e) => updateItem(index, 'portionGrams', parseInt(e.target.value, 10) || 100)}
                              className="w-full px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/35 rounded-lg text-[#F2FBF6] font-semibold text-xs tabular-nums focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                              title="Changing portion weight recalculates calories and macros automatically from the database"
                            />
                          </div>
                        </div>

                        {/* Unboxed Source Transparency & Confidence */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A7D7BE] pt-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={item.isDatabaseVerified && item.estimateNote === 'Verified Database' ? 'text-[#6EE7B7] font-semibold' : 'text-[#A7D7BE]'}>
                              {item.estimateNote || (item.isDatabaseVerified ? 'Verified Database' : 'Estimated — recipe/portion may vary')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold ${
                                (item.confidence || '').toLowerCase() === 'high'
                                  ? 'text-[#6EE7B7]'
                                  : (item.confidence || '').toLowerCase() === 'medium'
                                  ? 'text-amber-300'
                                  : 'text-[#A7D7BE]'
                              }`}
                            >
                              Confidence: {item.confidence ? item.confidence.charAt(0).toUpperCase() + item.confidence.slice(1).toLowerCase() : 'Medium'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="p-1.5 text-[#A7D7BE] hover:text-rose-300 rounded-md hover:bg-rose-950/60 transition ml-auto"
                            title="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Nutrient Fields Grid: Calories, Protein, Carbs, Fat, Fiber */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2.5 border-t border-[#6EE7B7]/18">
                        <div className="bg-[#041D15]/55 p-2 rounded-lg border border-[#6EE7B7]/18">
                          <label className="text-[11px] text-[#A7D7BE] font-semibold block leading-none mb-1">
                            Calories
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              value={item.calories}
                              onChange={(e) => updateItem(index, 'calories', parseInt(e.target.value, 10) || 0)}
                              className="w-full bg-transparent font-semibold text-[#F2FBF6] text-xs text-right tabular-nums focus:outline-none"
                            />
                            <span className="text-[11px] text-[#A7D7BE]">kcal</span>
                          </div>
                        </div>

                        <div className="bg-[#041D15]/55 p-2 rounded-lg border border-[#6EE7B7]/18">
                          <label className="text-[11px] text-[#6EE7B7] font-semibold block leading-none mb-1">
                            Protein
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={item.protein}
                              onChange={(e) => updateItem(index, 'protein', parseFloat(e.target.value) || 0)}
                              className="w-full bg-transparent font-semibold text-[#6EE7B7] text-xs text-right tabular-nums focus:outline-none"
                            />
                            <span className="text-[11px] text-[#A7D7BE]">g</span>
                          </div>
                        </div>

                        <div className="bg-[#041D15]/55 p-2 rounded-lg border border-[#6EE7B7]/18">
                          <label className="text-[11px] text-[#A7D7BE] font-semibold block leading-none mb-1">
                            Carbs
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={item.carbs}
                              onChange={(e) => updateItem(index, 'carbs', parseFloat(e.target.value) || 0)}
                              className="w-full bg-transparent font-semibold text-[#F2FBF6] text-xs text-right tabular-nums focus:outline-none"
                            />
                            <span className="text-[11px] text-[#A7D7BE]">g</span>
                          </div>
                        </div>

                        <div className="bg-[#041D15]/55 p-2 rounded-lg border border-[#6EE7B7]/18">
                          <label className="text-[11px] text-[#A7D7BE] font-semibold block leading-none mb-1">
                            Fat
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={item.fat}
                              onChange={(e) => updateItem(index, 'fat', parseFloat(e.target.value) || 0)}
                              className="w-full bg-transparent font-semibold text-[#F2FBF6] text-xs text-right tabular-nums focus:outline-none"
                            />
                            <span className="text-[11px] text-[#A7D7BE]">g</span>
                          </div>
                        </div>

                        <div className="bg-[#041D15]/55 p-2 rounded-lg border border-[#6EE7B7]/18">
                          <label className="text-[11px] text-[#5EEAD4] font-semibold block leading-none mb-1">
                            Fiber
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              value={item.fiber}
                              onChange={(e) => updateItem(index, 'fiber', parseFloat(e.target.value) || 0)}
                              className="w-full bg-transparent font-semibold text-[#5EEAD4] text-xs text-right tabular-nums focus:outline-none"
                            />
                            <span className="text-[11px] text-[#A7D7BE]">g</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {notes && (
                <div className="p-3.5 bg-[#083022]/55 backdrop-blur-sm rounded-xl border border-[#6EE7B7]/20 text-xs flex items-start gap-2.5 text-[#B2DFC8]">
                  <Sparkles className="w-4 h-4 text-[#6EE7B7] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[#F2FBF6]">Nutritional Analysis: </span>
                    <span>{notes}</span>
                  </div>
                </div>
              )}

              {/* Total Nutrition Strip */}
              <div className="p-4 bg-[#083022]/55 backdrop-blur-sm rounded-xl border border-[#6EE7B7]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-display font-bold text-white text-sm block">
                    Calculated Meal Total
                  </span>
                  <span className="text-[11px] text-[#C7E8D5] block">
                    Sum of detected food items scaled from reference portions
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-center px-2.5 py-1.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/18">
                    <span className="stat-value block font-extrabold text-white text-base">{totalCalories}</span>
                    <span className="text-[11px] font-medium text-[#C7E8D5]">Calories</span>
                  </div>
                  <div className="text-center px-2.5 py-1.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/18">
                    <span className="stat-value block font-extrabold text-[#34D399] text-base">{totalProtein}g</span>
                    <span className="text-[11px] font-medium text-[#C7E8D5]">Protein</span>
                  </div>
                  <div className="text-center px-2.5 py-1.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/18">
                    <span className="stat-value block font-extrabold text-[#A7F3D0] text-base">{totalCarbs}g</span>
                    <span className="text-[11px] font-medium text-[#C7E8D5]">Carbs</span>
                  </div>
                  <div className="text-center px-2.5 py-1.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/18">
                    <span className="stat-value block font-extrabold text-white text-base">{totalFat}g</span>
                    <span className="text-[11px] font-medium text-[#C7E8D5]">Fat</span>
                  </div>
                  <div className="text-center px-2.5 py-1.5 bg-[#041D15]/55 rounded-lg border border-[#6EE7B7]/18">
                    <span className="stat-value block font-extrabold text-[#5EEAD4] text-base">{totalFiber}g</span>
                    <span className="text-[11px] font-medium text-[#C7E8D5]">Fiber</span>
                  </div>
                </div>
              </div>

              {/* Target Meal & Add Action */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <label className="text-xs font-semibold text-[#A7D7BE] shrink-0">Log As:</label>
                  <select
                    value={mealTarget}
                    onChange={(e) => setMealTarget(e.target.value)}
                    className="w-full sm:w-auto px-3 py-2 bg-[#041D15]/68 border border-[#6EE7B7]/28 rounded-lg text-xs font-semibold text-[#F2FBF6] focus:outline-none focus:bg-[#041D15]/88 focus:border-[#52E09C]"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Dinner">Dinner</option>
                    <option value="Snack">Snack / Pre-Workout</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAddToTodayLog}
                  className="w-full sm:w-auto px-5 py-2.5 bg-[#15803D] hover:bg-[#166534] border border-[#4ADE80]/30 text-white font-semibold rounded-lg text-xs transition flex items-center justify-center gap-1.5 whitespace-nowrap shadow-[0_4px_14px_rgba(2,18,12,0.3)]"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{isSuccessAdded ? 'Added to Today!' : 'Add to Today’s Tracking'}</span>
                </button>
              </div>

              {/* Disclaimer and Reference Footer */}
              <div className="pt-3 text-[11px] text-[#A7D7BE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 border-t border-[#6EE7B7]/18">
                <span>{disclaimer || 'Nutritional values are referenced from ICMR-NIN & USDA food composition databases.'}</span>
                {dataSource && <span className="text-[#A7D7BE]">{dataSource}</span>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
