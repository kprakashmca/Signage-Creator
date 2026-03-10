import React, { useState, useCallback, useRef } from 'react';
import { 
  Upload, 
  Plus, 
  Download, 
  Trash2, 
  Layout, 
  Type, 
  Palette, 
  FileText, 
  ChevronRight,
  Settings,
  Eye,
  Code,
  Image as ImageIcon,
  FileDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { useDropzone } from 'react-dropzone';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface SignageData {
  id: string;
  size: string;
  backgroundColor: string;
  font: string;
  header: string;
  body: string;
  promoText: string;
  price: string;
  cta: string;
  displayDates: string;
  footer: string;
  refCode: string;
}

// --- Components ---

const SignagePreview = React.forwardRef<HTMLDivElement, { data: SignageData }>(({ data }, ref) => {
  // Parse size (e.g., "11x17")
  const [widthStr, heightStr] = data.size.toLowerCase().split('x');
  const width = parseFloat(widthStr) || 11;
  const height = parseFloat(heightStr) || 17;
  
  const aspectRatio = width / height;
  
  const colorMap: Record<string, string> = {
    'Navy': '#000080',
    'Red': '#E31837',
    'Black': '#1A1A1A',
    'White': '#FFFFFF',
    'Gold': '#D4AF37',
    'Yellow': '#FFD700',
  };

  const bgColor = data.backgroundColor.startsWith('#') 
    ? data.backgroundColor 
    : (colorMap[data.backgroundColor] || data.backgroundColor || '#E31837');

  const isDark = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness < 128;
  };

  const textColor = isDark(bgColor) ? '#FFFFFF' : '#1A1A1A';

  const renderPrice = (price: string) => {
    const match = price.match(/^(\d+)(% OFF)$/i);
    if (match) {
      return (
        <div className="flex items-center leading-[0.8]">
          <span className="text-[32cqw] font-black tracking-tighter">{match[1]}</span>
          <div className="flex flex-col items-start ml-[1cqw]">
            <span className="text-[11cqw] font-black leading-none">%</span>
            <span className="text-[11cqw] font-black leading-none">OFF</span>
          </div>
        </div>
      );
    }
    return <span className="text-[20cqw] font-black leading-none tracking-tighter">{price}</span>;
  };

  return (
    <div 
      ref={ref}
      className="relative shadow-2xl overflow-hidden mx-auto bg-white"
      style={{ 
        width: '100%', 
        maxWidth: '800px', 
        aspectRatio: `${aspectRatio}`,
        backgroundColor: bgColor,
        color: textColor,
        fontFamily: data.font || 'Inter, sans-serif',
        containerType: 'inline-size'
      }}
    >
      {/* Main Content Area */}
      <div className="absolute inset-0 flex flex-col items-center px-[8%] py-[10%] text-center uppercase">
        
        {/* Promo Text */}
        <div className="mb-[2cqw]">
          <span className="text-[6cqw] font-bold leading-tight tracking-tight">
            {data.promoText || 'BUY 1, GET THE 2ND'}
          </span>
        </div>

        {/* Price Section */}
        <div className="flex-grow flex items-center justify-center w-full">
          {renderPrice(data.price || '25% OFF')}
        </div>

        {/* Header (Product Name) */}
        <div className="w-full mt-[2cqw] mb-[6cqw]">
          <h1 className="text-[7.5cqw] font-bold leading-none">
            {data.header || 'ALL Frozen Fish Food'}
          </h1>
        </div>

        {/* Body & Footer (Small Text) */}
        <div className="w-full space-y-[1cqw] mb-[8cqw]">
          <p className="text-[2.5cqw] font-medium normal-case opacity-90">
            {data.body || 'With Treats Rewards. While supplies last. Discount taken at register.'}
          </p>
          <p className="text-[2.5cqw] font-medium normal-case opacity-90">
            {data.footer || 'Discount taken on lowest priced qualifying item(s) purchased. Mix & match allowed.'}
          </p>
        </div>

        {/* Bottom Metadata */}
        <div className="w-full flex justify-between items-end text-[3cqw] font-medium normal-case">
          <span>Display {data.displayDates || '12/29/25 - 2/1/26'}</span>
          <span className="text-[2.5cqw] opacity-80 uppercase">{data.refCode || 'US_JAN_ML_SP_4x4_FROZ'}</span>
        </div>
      </div>
    </div>
  );
});

export default function App() {
  const [data, setData] = useState<SignageData[]>([
    {
      id: '1',
      size: '11x11',
      backgroundColor: 'Red',
      font: 'Inter',
      header: 'ALL Frozen Fish Food',
      body: 'With Treats Rewards. While supplies last. Discount taken at register.',
      promoText: 'BUY 1, GET THE 2ND',
      price: '25% OFF',
      cta: 'Shop Now',
      displayDates: '12/29/25 - 2/1/26',
      footer: 'Discount taken on lowest priced qualifying item(s) purchased. Mix & match allowed.',
      refCode: 'US_JAN_ML_SP_4x4_FROZ'
    }
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'preview' | 'code' | 'specs'>('preview');
  const [isDownloading, setIsDownloading] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  const downloadSign = async (type: 'png' | 'pdf') => {
    if (!previewRef.current) return;
    setIsDownloading(true);
    
    try {
      const canvas = await html2canvas(previewRef.current, {
        scale: 4, // High quality scale
        useCORS: true,
        backgroundColor: null,
      });

      if (type === 'png') {
        const link = document.createElement('a');
        link.download = `Signage_${currentSign.header.replace(/\s+/g, '_')}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      } else {
        const sizeParts = currentSign.size.split('x');
        const wIn = parseFloat(sizeParts[0]) || 11;
        const hIn = parseFloat(sizeParts[1]) || 17;
        
        // Convert to points (1 inch = 72 points) for jsPDF format
        const wPt = wIn * 72;
        const hPt = hIn * 72;
        
        const pdf = new jsPDF({
          orientation: wIn > hIn ? 'landscape' : 'portrait',
          unit: 'pt',
          format: [wPt, hPt]
        });
        
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, wPt, hPt);
        pdf.save(`Signage_${currentSign.header.replace(/\s+/g, '_')}.pdf`);
      }
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const bstr = e.target?.result;
      if (typeof bstr !== 'string') return;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const jsonData = XLSX.utils.sheet_to_json(ws) as any[];
      
      const mappedData: SignageData[] = jsonData.map((row) => ({
        id: Math.random().toString(36).substr(2, 9),
        size: row.Size || row.size || '11x17',
        backgroundColor: row['Background Color'] || row.color || 'Red',
        font: row.Font || row.font || 'Inter',
        header: row.Header || row.header || row.Headline || row.headline || row.Content || 'Header',
        body: row.Body || row.body || '',
        promoText: row['Promo Text'] || row.promo || 'BUY 1, GET THE 2ND',
        price: row.Price || row.price || '25% OFF',
        cta: row.CTA || row.cta || '',
        displayDates: row['Display Dates'] || row.dates || '12/29/25 - 2/1/26',
        footer: row.Footer || row.footer || row['Fine Print'] || row.fineprint || '',
        refCode: row.Ref || row.ref || row['Ref Code'] || row.reference || ''
      }));

      setData(mappedData);
      setSelectedIndex(0);
    };
    reader.readAsBinaryString(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv']
    }
  } as any);

  const currentSign = data[selectedIndex] || data[0];

  const generateHTML = (sign: SignageData) => {
    const [wIn, hIn] = sign.size.split('x').map(parseFloat);
    const width = wIn || 11;
    const height = hIn || 17;
    
    // Scale factor based on width (using 11 inches as base)
    const scale = width / 11;

    const priceMatch = sign.price.match(/^(\d+)(% OFF)$/i);
    const priceHTML = priceMatch 
      ? `<div style="display: flex; align-items: center; justify-content: center; line-height: 0.8;">
           <span style="font-size: ${2.8 * scale}in; font-weight: 900; letter-spacing: -0.05em;">${priceMatch[1]}</span>
           <div style="display: flex; flex-direction: column; align-items: flex-start; margin-left: ${0.1 * scale}in;">
             <span style="font-size: ${0.9 * scale}in; font-weight: 900; line-height: 1;">%</span>
             <span style="font-size: ${0.9 * scale}in; font-weight: 900; line-height: 1;">OFF</span>
           </div>
         </div>`
      : `<div style="font-size: ${1.8 * scale}in; font-weight: 900;">${sign.price}</div>`;

    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
    body { margin: 0; padding: 0; font-family: 'Inter', sans-serif; }
    .sign {
      width: ${width}in;
      height: ${height}in;
      background-color: ${sign.backgroundColor === 'Red' ? '#E31837' : sign.backgroundColor};
      color: white;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      text-align: center;
      padding: ${0.8 * scale}in;
      box-sizing: border-box;
      text-transform: uppercase;
    }
    .promo { font-size: ${0.5 * scale}in; font-weight: 700; letter-spacing: -0.01em; margin-bottom: ${0.2 * scale}in; }
    .price-container { flex-grow: 1; display: flex; align-items: center; justify-content: center; width: 100%; }
    .header { font-size: ${0.75 * scale}in; font-weight: 700; line-height: 1; margin: ${0.2 * scale}in 0; }
    .body-section { width: 100%; margin-bottom: ${0.4 * scale}in; }
    .body-text { font-size: ${0.22 * scale}in; font-weight: 500; opacity: 0.9; text-transform: none; margin: ${0.05 * scale}in 0; }
    .footer-meta { font-size: ${0.28 * scale}in; font-weight: 500; text-transform: none; width: 100%; display: flex; justify-content: space-between; align-items: flex-end; }
  </style>
</head>
<body>
  <div class="sign">
    <div class="promo">${sign.promoText}</div>
    <div class="price-container">${priceHTML}</div>
    <div class="header">${sign.header}</div>
    <div class="body-section">
      <div class="body-text">${sign.body}</div>
      <div class="body-text">${sign.footer}</div>
    </div>
    <div class="footer-meta">
      <div>Display ${sign.displayDates}</div>
      <div style="font-size: ${0.22 * scale}in; opacity: 0.8; text-transform: uppercase;">${sign.refCode}</div>
    </div>
  </div>
</body>
</html>`;
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-red-100">
      {/* Header */}
      <header className="h-16 border-b border-black/5 bg-white flex items-center justify-between px-8 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#E31837] rounded-lg flex items-center justify-center">
            <Layout className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none">Signage Creator</h1>
            <p className="text-xs text-black/40 font-medium">Retail In-store Marketing</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button className="p-2 hover:bg-black/5 rounded-full transition-colors">
            <Settings className="w-5 h-5 text-black/60" />
          </button>
          <div className="h-8 w-[1px] bg-black/5" />
          <button className="flex items-center gap-2 bg-[#1A1A1A] text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-black/80 transition-all shadow-lg shadow-black/10">
            <Download className="w-4 h-4" />
            Export All
          </button>
        </div>
      </header>

      <main className="flex h-[calc(100vh-64px)] overflow-hidden">
        {/* Sidebar / Data List */}
        <aside className="w-80 border-r border-black/5 bg-white flex flex-col">
          <div className="p-6 border-b border-black/5">
            <div 
              {...getRootProps()} 
              className={cn(
                "border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer",
                isDragActive ? "border-[#E31837] bg-red-50" : "border-black/10 hover:border-black/20"
              )}
            >
              <input {...getInputProps()} />
              <Upload className="w-8 h-8 mx-auto mb-2 text-black/40" />
              <p className="text-xs font-semibold text-black/60">Drop Excel file here</p>
              <p className="text-[10px] text-black/40 mt-1">Expected: Header, Body, Footer, Price, etc.</p>
            </div>
          </div>

          <div className="flex-grow overflow-y-auto p-4 space-y-2">
            <div className="flex items-center justify-between px-2 mb-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-black/40">Signage Queue</h2>
              <button 
                onClick={() => setData([...data, { ...data[0], id: Math.random().toString() }])}
                className="p-1 hover:bg-black/5 rounded text-[#E31837]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {data.map((sign, idx) => (
              <button
                key={sign.id}
                onClick={() => setSelectedIndex(idx)}
                className={cn(
                  "w-full text-left p-4 rounded-xl transition-all group relative",
                  selectedIndex === idx 
                    ? "bg-[#1A1A1A] text-white shadow-xl shadow-black/10" 
                    : "hover:bg-black/5"
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={cn(
                    "text-[10px] font-bold uppercase tracking-widest",
                    selectedIndex === idx ? "text-white/60" : "text-black/40"
                  )}>
                    {sign.size}
                  </span>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 
                      className="w-3.5 h-3.5 text-red-500 cursor-pointer" 
                      onClick={(e) => {
                        e.stopPropagation();
                        setData(data.filter((_, i) => i !== idx));
                        if (selectedIndex >= idx) setSelectedIndex(Math.max(0, selectedIndex - 1));
                      }}
                    />
                  </div>
                </div>
                <h3 className="font-bold text-sm truncate">{sign.header}</h3>
                <p className={cn(
                  "text-xs truncate",
                  selectedIndex === idx ? "text-white/60" : "text-black/40"
                )}>
                  {sign.promoText} {sign.price}
                </p>
              </button>
            ))}
          </div>
        </aside>

        {/* Editor / Preview Area */}
        <section className="flex-grow flex flex-col bg-[#F8F9FA]">
          {/* Toolbar */}
          <div className="h-14 bg-white border-b border-black/5 flex items-center justify-between px-6">
            <div className="flex items-center gap-1 bg-black/5 p-1 rounded-lg">
              <button 
                onClick={() => setViewMode('preview')}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold transition-all",
                  viewMode === 'preview' ? "bg-white text-[#1A1A1A] shadow-sm" : "text-black/40 hover:text-black/60"
                )}
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
              <button 
                onClick={() => setViewMode('specs')}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold transition-all",
                  viewMode === 'specs' ? "bg-white text-[#1A1A1A] shadow-sm" : "text-black/40 hover:text-black/60"
                )}
              >
                <FileText className="w-3.5 h-3.5" />
                Specs
              </button>
              <button 
                onClick={() => setViewMode('code')}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold transition-all",
                  viewMode === 'code' ? "bg-white text-[#1A1A1A] shadow-sm" : "text-black/40 hover:text-black/60"
                )}
              >
                <Code className="w-3.5 h-3.5" />
                HTML/CSS
              </button>
            </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-bold text-black/40">
              <FileText className="w-4 h-4" />
              {currentSign.size}
            </div>
            <div className="h-4 w-[1px] bg-black/10" />
            <div className="flex items-center gap-2 text-xs font-bold text-black/40">
              <Palette className="w-4 h-4" />
              {currentSign.backgroundColor}
            </div>
            <div className="h-4 w-[1px] bg-black/10" />
            <div className="flex items-center gap-1">
              <button 
                onClick={() => downloadSign('png')}
                disabled={isDownloading}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold bg-[#E31837] text-white hover:bg-red-700 disabled:opacity-50 transition-all"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                PNG
              </button>
              <button 
                onClick={() => downloadSign('pdf')}
                disabled={isDownloading}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold bg-[#1A1A1A] text-white hover:bg-black/80 disabled:opacity-50 transition-all"
              >
                <FileDown className="w-3.5 h-3.5" />
                PDF
              </button>
            </div>
          </div>
          </div>

          {/* Canvas Area */}
          <div className="flex-grow overflow-auto p-12 flex items-center justify-center">
            <AnimatePresence mode="wait">
              {viewMode === 'preview' ? (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full max-w-2xl"
                >
                  <SignagePreview ref={previewRef} data={currentSign} />
                </motion.div>
              ) : viewMode === 'specs' ? (
                <motion.div
                  key="specs"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="w-full max-w-2xl bg-white rounded-2xl p-8 shadow-xl border border-black/5"
                >
                  <h2 className="text-xl font-bold mb-6">Design Specifications</h2>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-black/5 rounded-xl">
                        <p className="text-[10px] font-bold text-black/40 uppercase mb-1">Dimensions</p>
                        <p className="text-sm font-bold">{currentSign.size} inches</p>
                      </div>
                      <div className="p-4 bg-black/5 rounded-xl">
                        <p className="text-[10px] font-bold text-black/40 uppercase mb-1">Color Palette</p>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: currentSign.backgroundColor === 'Red' ? '#E31837' : currentSign.backgroundColor }} />
                          <p className="text-sm font-bold">{currentSign.backgroundColor}</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 bg-black/5 rounded-xl">
                      <p className="text-[10px] font-bold text-black/40 uppercase mb-1">Typography</p>
                      <p className="text-sm font-bold">{currentSign.font || 'Inter'} (Bold 72pt Header, Black 120pt Price)</p>
                      <p className="text-xs text-black/40 mt-1">Optical sizing applied for distance readability.</p>
                    </div>
                    <div className="p-4 bg-black/5 rounded-xl">
                      <p className="text-[10px] font-bold text-black/40 uppercase mb-1">Visual Hierarchy</p>
                      <p className="text-sm font-bold">Centered Justification, F-Pattern Flow</p>
                      <p className="text-xs text-black/40 mt-1">Price point ({currentSign.price}) prioritized as primary focal element.</p>
                    </div>
                    <div className="p-4 bg-black/5 rounded-xl">
                      <p className="text-[10px] font-bold text-black/40 uppercase mb-1">Safety Margin</p>
                      <p className="text-sm font-bold">10% Inner Safe Zone</p>
                      <p className="text-xs text-black/40 mt-1">Prevents content cutoff during high-volume printing.</p>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="code"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="w-full max-w-3xl bg-[#1A1A1A] rounded-2xl overflow-hidden shadow-2xl"
                >
                  <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                    <span className="text-white/40 text-xs font-bold uppercase tracking-widest">Source Code</span>
                    <button 
                      onClick={() => navigator.clipboard.writeText(generateHTML(currentSign))}
                      className="text-white/60 hover:text-white text-xs font-bold flex items-center gap-2"
                    >
                      <Code className="w-4 h-4" />
                      Copy Code
                    </button>
                  </div>
                  <pre className="p-8 text-white/80 text-sm font-mono overflow-auto max-h-[600px] leading-relaxed">
                    {generateHTML(currentSign)}
                  </pre>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Quick Edit Bar */}
          <div className="h-24 bg-white border-t border-black/5 p-4 flex items-center gap-6 overflow-x-auto">
            <div className="flex flex-col gap-1 min-w-[150px]">
              <label className="text-[10px] font-bold text-black/40 uppercase">Header</label>
              <input 
                value={currentSign.header}
                onChange={(e) => {
                  const newData = [...data];
                  newData[selectedIndex].header = e.target.value;
                  setData(newData);
                }}
                className="text-sm font-medium border-b border-black/10 focus:border-[#E31837] outline-none py-1"
              />
            </div>
            <div className="flex flex-col gap-1 min-w-[150px]">
              <label className="text-[10px] font-bold text-black/40 uppercase">Promo Text</label>
              <input 
                value={currentSign.promoText}
                onChange={(e) => {
                  const newData = [...data];
                  newData[selectedIndex].promoText = e.target.value;
                  setData(newData);
                }}
                className="text-sm font-medium border-b border-black/10 focus:border-[#E31837] outline-none py-1"
              />
            </div>
            <div className="flex flex-col gap-1 min-w-[150px]">
              <label className="text-[10px] font-bold text-black/40 uppercase">Body</label>
              <input 
                value={currentSign.body}
                onChange={(e) => {
                  const newData = [...data];
                  newData[selectedIndex].body = e.target.value;
                  setData(newData);
                }}
                className="text-sm font-medium border-b border-black/10 focus:border-[#E31837] outline-none py-1"
              />
            </div>
            <div className="flex flex-col gap-1 min-w-[150px]">
              <label className="text-[10px] font-bold text-black/40 uppercase">Footer</label>
              <input 
                value={currentSign.footer}
                onChange={(e) => {
                  const newData = [...data];
                  newData[selectedIndex].footer = e.target.value;
                  setData(newData);
                }}
                className="text-sm font-medium border-b border-black/10 focus:border-[#E31837] outline-none py-1"
              />
            </div>
            <div className="flex flex-col gap-1 min-w-[100px]">
              <label className="text-[10px] font-bold text-black/40 uppercase">Price/Offer</label>
              <input 
                value={currentSign.price}
                onChange={(e) => {
                  const newData = [...data];
                  newData[selectedIndex].price = e.target.value;
                  setData(newData);
                }}
                className="text-sm font-medium border-b border-black/10 focus:border-[#E31837] outline-none py-1"
              />
            </div>
            <div className="flex flex-col gap-1 min-w-[150px]">
              <label className="text-[10px] font-bold text-black/40 uppercase">Ref Code</label>
              <input 
                value={currentSign.refCode}
                onChange={(e) => {
                  const newData = [...data];
                  newData[selectedIndex].refCode = e.target.value;
                  setData(newData);
                }}
                className="text-sm font-medium border-b border-black/10 focus:border-[#E31837] outline-none py-1"
              />
            </div>
            <div className="flex flex-col gap-1 min-w-[100px]">
              <label className="text-[10px] font-bold text-black/40 uppercase">Size</label>
              <select 
                value={currentSign.size}
                onChange={(e) => {
                  const newData = [...data];
                  newData[selectedIndex].size = e.target.value;
                  setData(newData);
                }}
                className="text-sm font-medium border-b border-black/10 focus:border-[#E31837] outline-none py-1 bg-transparent"
              >
                <option value="11x17">11x17</option>
                <option value="11x11">11x11</option>
                <option value="8.5x11">8.5x11</option>
                <option value="5x7">5x7</option>
                <option value="24x36">24x36</option>
              </select>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
