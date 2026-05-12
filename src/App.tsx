import React, { useState, useRef, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Plus, Trash2, FileText, Calendar, Hash, User, Building, Mail, Landmark } from 'lucide-react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { cn } from './lib/utils';

interface LineItem {
  id: string;
  date: string;
  description: string;
  quantity: number;
  rate: number;
}

const DEFAULT_RATE = 0;

const BILLED_TO = {
  name: "RTD Mechanical Ltd",
  address: "Unit C3 Canklow Meadows",
  city: "Industrial Estate",
  postcode: "S60 2XL",
};

interface InvoiceTemplateProps {
  invoiceNumber: string;
  items: LineItem[];
  issueDate: string;
  dueDate: string;
  billingStart: string;
  billingEnd: string;
  totalAmount: number;
  calculateAmount: (qty: number, rate: number) => number;
  billedFrom: {
    name: string;
    address: string;
    city: string;
    postcode: string;
  };
  bankDetails: {
    accountNumber: string;
    sortCode: string;
  };
}

const InvoiceTemplate = React.forwardRef<HTMLDivElement, InvoiceTemplateProps>(({
  invoiceNumber,
  items,
  issueDate,
  dueDate,
  billingStart,
  billingEnd,
  totalAmount,
  calculateAmount,
  billedFrom,
  bankDetails
}, ref) => (
  <div 
    ref={ref}
    className="bg-white w-[750px] min-h-[1050px] shadow-2xl rounded-sm border border-slate-200 p-16 flex flex-col"
  >
    {/* Header */}
    <div className="flex justify-between items-start mb-16">
      <div className="space-y-1">
        <h2 className="text-4xl font-extralight text-slate-300 tracking-tightest uppercase">Invoice</h2>
        <p className="text-slate-900 font-black text-lg">#{invoiceNumber}</p>
      </div>
      <div className="text-right">
        <div className="font-black text-slate-900 text-lg mb-1">{billedFrom.name || "Your Name"}</div>
        <div className="text-sm text-slate-500">{billedFrom.address}</div>
        <div className="text-sm text-slate-500">{billedFrom.city}</div>
        <div className="text-sm text-slate-500">{billedFrom.postcode}</div>
      </div>
    </div>

    {/* Client Detail */}
    <div className="grid grid-cols-2 gap-12 mb-16">
      <div>
        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Billed To</h3>
        <div className="text-slate-900 font-bold text-base">{BILLED_TO.name}</div>
        <div className="text-sm text-slate-500 mt-1">{BILLED_TO.address}</div>
        <div className="text-sm text-slate-500">{BILLED_TO.city}</div>
        <div className="text-sm text-slate-500">{BILLED_TO.postcode}</div>
      </div>
      <div className="text-right flex flex-col justify-end">
        <div className="space-y-2">
          <div className="flex justify-end gap-6">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Date Issued</span>
            <span className="text-xs font-semibold text-slate-700">{new Date(issueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
          </div>
          <div className="flex justify-end gap-6">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Due Date</span>
            <span className="text-xs font-semibold text-red-500">{new Date(dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
          </div>
          {billingStart && billingEnd && (
            <div className="flex justify-end gap-6 pt-2 mt-2 border-t border-slate-50">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">Period</span>
              <span className="text-xs font-medium text-slate-500">
                {new Date(billingStart).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} — {new Date(billingEnd).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>

    {/* Items Table */}
    <div className="flex-1">
      <table className="w-full">
        <thead className="border-b-2 border-slate-100">
          <tr className="text-left">
            <th className="pb-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Date</th>
            <th className="pb-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Description</th>
            <th className="pb-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] text-right px-6">Qty</th>
            <th className="pb-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] text-right px-6">Rate</th>
            <th className="pb-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {items.map((item) => (
            <tr key={item.id} className="group">
              <td className="py-6 align-top text-xs font-semibold text-slate-500 whitespace-nowrap pr-4">
                {item.date ? new Date(item.date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' }) : '-'}
              </td>
              <td className="py-6 align-top">
                <div className="font-bold text-slate-800 text-sm">{item.description || "Untitled Service"}</div>
              </td>
              <td className="py-6 text-right px-6 align-top text-sm font-medium text-slate-500">
                {item.quantity}
              </td>
              <td className="py-6 text-right px-6 align-top text-sm font-medium text-slate-500 whitespace-nowrap">
                £{item.rate.toFixed(2)}
              </td>
              <td className="py-6 text-right align-top text-sm font-bold text-slate-900">
                £{calculateAmount(item.quantity, item.rate).toLocaleString('en-GB', { minimumFractionDigits: 2 })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    {/* Totals & Bank Details */}
    <div className="mt-auto pt-16 border-t border-slate-100">
      <div className="flex justify-between items-start">
        <div className="bg-slate-50 p-6 rounded-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-3">
            <Landmark className="w-4 h-4 text-blue-600" />
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bank Details</h4>
          </div>
          <div className="space-y-1">
            <div className="flex gap-4 text-xs">
              <span className="text-slate-400 font-medium w-24">Account No:</span>
              <span className="text-slate-800 font-bold">{bankDetails.accountNumber || "XXXXXXXX"}</span>
            </div>
            <div className="flex gap-4 text-xs">
              <span className="text-slate-400 font-medium w-24">Sort Code:</span>
              <span className="text-slate-800 font-bold">{bankDetails.sortCode || "XX-XX-XX"}</span>
            </div>
          </div>
        </div>
        
        <div className="w-72 space-y-4">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-400 uppercase tracking-widest">Subtotal</span>
            <span className="text-slate-800 tracking-tight">£{totalAmount.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between items-center pt-6 border-t border-slate-200">
            <span className="text-sm font-black text-slate-900 uppercase tracking-[0.2em]">Total Due</span>
            <span className="text-3xl font-black text-blue-600 tracking-tighter font-mono">
              £{totalAmount.toLocaleString('en-GB', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>
    </div>

    {/* Footer Note */}
    <div className="mt-20 text-[10px] text-slate-400 text-center uppercase tracking-[0.4em] font-bold border-t border-slate-50 pt-10">
      Thank you for your business
    </div>
  </div>
));

InvoiceTemplate.displayName = 'InvoiceTemplate';

export default function App() {
  const [invoiceNumber, setInvoiceNumber] = useState('INV-');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [billingStart, setBillingStart] = useState('');
  const [billingEnd, setBillingEnd] = useState('');
  
  const [billedFrom, setBilledFrom] = useState({
    name: '',
    address: '',
    city: '',
    postcode: '',
  });

  const [bankDetails, setBankDetails] = useState({
    accountNumber: '',
    sortCode: '',
  });
  
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', date: new Date().toISOString().split('T', 1)[0], description: '', quantity: 0, rate: DEFAULT_RATE },
  ]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const invoiceRef = useRef<HTMLDivElement>(null);

  const calculateAmount = (qty: number, rate: number) => {
    return qty * rate;
  };

  const totalAmount = useMemo(() => {
    return items.reduce((acc, item) => acc + calculateAmount(item.quantity, item.rate), 0);
  }, [items]);

  const addItem = () => {
    setItems([...items, { id: crypto.randomUUID(), date: new Date().toISOString().split('T')[0], description: '', quantity: 0, rate: 0 }]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, updates: Partial<LineItem>) => {
    setItems(items.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const handleDownloadPDF = async () => {
    const element = invoiceRef.current;
    if (!element || isGenerating) return;

    try {
      setIsGenerating(true);
      
      // We use a small timeout to ensure the DOM is stable
      await new Promise(resolve => setTimeout(resolve, 500));

      const dataUrl = await toPng(element, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        // Important: ensures the capture happens even if the element is scrolled or off-screen
        skipFonts: false,
      });

      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`invoice-${invoiceNumber || 'draft'}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('PDF generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen lg:h-screen bg-slate-100 font-sans text-slate-900 lg:overflow-hidden">
      {/* Hidden container for PDF capture - always rendered but off-screen */}
      <div className="fixed overflow-hidden opacity-0 pointer-events-none" style={{ left: '-9999px', top: 0 }}>
        <InvoiceTemplate 
          ref={invoiceRef}
          invoiceNumber={invoiceNumber}
          items={items}
          issueDate={issueDate}
          dueDate={dueDate}
          billingStart={billingStart}
          billingEnd={billingEnd}
          totalAmount={totalAmount}
          calculateAmount={calculateAmount}
          billedFrom={billedFrom}
          bankDetails={bankDetails}
        />
      </div>

      {/* Sidebar Controls */}
      <aside className="w-full lg:w-80 bg-white lg:border-r border-slate-200 p-4 lg:p-6 flex flex-col shrink-0 lg:overflow-y-auto">
        <div className="flex items-center gap-3 mb-6 lg:mb-10">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-200">
            <FileText className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-800">Invoice</h1>
        </div>

        <div className="space-y-6 lg:space-y-8 flex-1 pb-32 lg:pb-0">
          {/* Billed From Section */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4">Billed From (Your Details)</label>
            <div className="space-y-3">
              <div className="relative group">
                <User className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Your Business/Name"
                  value={billedFrom.name}
                  onChange={(e) => setBilledFrom({ ...billedFrom, name: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
              <div className="relative group">
                <Building className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Address"
                  value={billedFrom.address}
                  onChange={(e) => setBilledFrom({ ...billedFrom, address: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="City"
                  value={billedFrom.city}
                  onChange={(e) => setBilledFrom({ ...billedFrom, city: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <input
                  type="text"
                  placeholder="Postcode"
                  value={billedFrom.postcode}
                  onChange={(e) => setBilledFrom({ ...billedFrom, postcode: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          </div>

          {/* Bank Details Section */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4">Bank Details</label>
            <div className="space-y-3">
              <div className="relative group">
                <Landmark className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Account Number"
                  value={bankDetails.accountNumber}
                  onChange={(e) => setBankDetails({ ...bankDetails, accountNumber: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
              <div className="relative group">
                <Hash className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Sort Code"
                  value={bankDetails.sortCode}
                  onChange={(e) => setBankDetails({ ...bankDetails, sortCode: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Settings Section */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4">Invoice Settings</label>
            <div className="space-y-4">
              <div className="relative group">
                <Hash className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Invoice No."
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-400 font-bold ml-1 uppercase">Issue Date</label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] text-slate-400 font-bold ml-1 uppercase">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <label className="text-[10px] text-slate-400 font-bold ml-1 uppercase">Billing Period</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={billingStart}
                      onChange={(e) => setBillingStart(e.target.value)}
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg text-[10px] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <input
                      type="date"
                      value={billingEnd}
                      onChange={(e) => setBillingEnd(e.target.value)}
                      className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-lg text-[10px] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Items Section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Line Items</label>
              <button
                onClick={addItem}
                className="p-1 px-2 text-[10px] font-bold uppercase tracking-wider text-blue-600 hover:bg-blue-50 rounded transition-colors"
              >
                + Add Item
              </button>
            </div>
            
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2 group"
                  >
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={item.date}
                        onChange={(e) => updateItem(item.id, { date: e.target.value })}
                        className="w-28 bg-white border border-slate-200 rounded px-2 py-1 text-[11px] font-bold text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                      />
                      <input
                        placeholder="Description"
                        value={item.description}
                        onChange={(e) => updateItem(item.id, { description: e.target.value })}
                        className="flex-1 min-w-0 bg-white border border-slate-200 rounded px-3 py-1 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      />
                      <button
                        onClick={() => removeItem(item.id)}
                        className="p-1 text-slate-300 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex gap-2 items-center">
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={item.quantity || ''}
                        onChange={(e) => updateItem(item.id, { quantity: Number(e.target.value) })}
                        className="w-12 bg-white border border-slate-200 rounded px-1.5 py-1 text-xs text-center"
                      />
                      <div className="relative flex-1">
                        <span className="absolute left-2 top-1.5 text-xs text-slate-400">£</span>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={item.rate || ''}
                          onChange={(e) => updateItem(item.id, { rate: Number(e.target.value) })}
                          className="w-full bg-white border border-slate-200 rounded pl-5 pr-1.5 py-1 text-xs focus:outline-none"
                        />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col items-center gap-3">
          <button 
            onClick={() => setShowPreview(!showPreview)}
            className="lg:hidden w-full py-3 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-slate-200 transition-colors"
          >
            {showPreview ? 'Hide Invoice Preview' : 'Show Invoice Preview'}
          </button>
          <div className="italic text-[10px] text-slate-400 text-center">
            Auto-saved to preview. Ready for export.
          </div>
        </div>
      </aside>

      {/* Main Preview - Shown on desktop or when toggled on mobile */}
      <main className={cn(
        "flex-1 bg-slate-100 p-4 lg:p-10 justify-center items-start lg:overflow-y-auto transition-all",
        showPreview ? "flex" : "hidden lg:flex"
      )}>
        <div className="relative group scale-[0.45] sm:scale-[0.7] md:scale-[0.8] lg:scale-100 origin-top">
          {/* Floating Actions */}
          <div className="absolute -right-16 top-0 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleDownloadPDF}
              disabled={isGenerating}
              className={cn(
                "p-3 rounded-full shadow-xl transition-all cursor-pointer",
                isGenerating ? "bg-slate-400 cursor-not-allowed" : "bg-blue-600 text-white hover:scale-110 active:scale-95"
              )}
              title="Download PDF"
            >
              {isGenerating ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Download className="w-5 h-5" />
              )}
            </button>
          </div>

          <InvoiceTemplate 
            invoiceNumber={invoiceNumber}
            items={items}
            issueDate={issueDate}
            dueDate={dueDate}
            billingStart={billingStart}
            billingEnd={billingEnd}
            totalAmount={totalAmount}
            calculateAmount={calculateAmount}
            billedFrom={billedFrom}
            bankDetails={bankDetails}
          />
        </div>
      </main>

      {/* Persistent Action Bar */}
      <div className="fixed bottom-0 lg:bottom-8 left-0 lg:left-1/2 lg:-translate-x-1/2 w-full lg:w-auto bg-white/90 backdrop-blur-md border-t lg:border border-slate-200 px-6 py-4 lg:rounded-full shadow-2xl flex items-center justify-between lg:justify-start gap-6 z-50">
        <div className="flex flex-col">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Total Payable</span>
          <span className="text-lg lg:text-xl font-black text-slate-900 leading-none tracking-tightest">£{totalAmount.toLocaleString('en-GB', { minimumFractionDigits: 2 })}</span>
        </div>
        <div className="hidden lg:block w-px h-8 bg-slate-200" />
        <button
          onClick={handleDownloadPDF}
          disabled={isGenerating}
          className={cn(
            "flex items-center gap-2 px-6 lg:px-8 py-3 rounded-full font-black uppercase tracking-widest text-[10px] lg:text-[11px] shadow-xl transition-all cursor-pointer",
            isGenerating 
              ? "bg-slate-100 text-slate-400 cursor-not-allowed" 
              : "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200 hover:scale-105 active:scale-95"
          )}
        >
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-500 rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              Export PDF
            </>
          )}
        </button>
      </div>
    </div>
  );
}
