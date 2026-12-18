import React from "react";
import { useApp } from "../../core/providers/AppContext";
import { X, ShoppingBag, ArrowRight, ShieldCheck, Tag } from "lucide-react";

export const CompareView: React.FC = () => {
  const { compareList, clearCompare, toggleCompare, moveToCart, buyNow, navigateTo } = useApp();

  if (!compareList || compareList.length === 0) {
    return (
      <div className="w-[min(1600px,96vw)] mx-auto px-6 py-24 min-h-[60vh] flex flex-col items-center justify-center font-sans">
        <h1 className="text-3xl font-serif text-luxury-black mb-4">Compare Drapes</h1>
        <p className="text-sm text-gray-500 mb-8 max-w-md text-center">
          You haven't selected any luxurious sarees to compare. Discover our collection and find the perfect weave.
        </p>
        <button 
          onClick={() => navigateTo("home")}
          className="bg-luxury-black text-white px-8 py-3 text-[10px] uppercase tracking-[0.2em] font-bold hover:bg-luxury-gold transition-colors"
        >
          Explore Collection
        </button>
      </div>
    );
  }

  return (
    <div className="w-[min(1600px,96vw)] mx-auto px-6 py-12 font-sans min-h-screen">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-serif text-luxury-black mb-2">Compare Collection</h1>
          <p className="text-xs tracking-widest text-gray-500 uppercase">Evaluating {compareList.length} Drapes</p>
        </div>
        <button 
          onClick={clearCompare}
          className="text-[10px] uppercase tracking-widest font-bold text-gray-400 hover:text-red-500 transition-colors"
        >
          Clear All
        </button>
      </div>

      <div className="overflow-x-auto pb-8">
        <table className="w-full min-w-[800px] border-collapse">
          <thead>
            <tr>
              <th className="p-4 bg-luxury-cream/20 text-left border-b border-gray-100 w-48 text-[10px] tracking-widest text-gray-500 uppercase font-semibold">Features</th>
              {compareList.map(item => (
                <th key={item.id} className="p-4 bg-white border-b border-gray-100 relative w-64 align-top">
                  <button 
                    onClick={() => toggleCompare(item)}
                    className="absolute top-2 right-2 p-1.5 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-full transition-colors z-10"
                  >
                    <X size={14} />
                  </button>
                  <div className="aspect-[3/4] overflow-hidden bg-gray-50 mb-4 cursor-pointer" onClick={() => navigateTo("product-details", item)}>
                    <img src={item.images[0] || ""} alt={item.name} className="w-full h-full object-cover hover:scale-105 transition-transform duration-700" />
                  </div>
                  <h3 className="font-serif text-luxury-black text-sm mb-1">{item.name}</h3>
                  <div className="flex items-center gap-2 mb-4">
                    <span className="font-mono text-sm font-semibold">₹{((item.price * (100 - (item.discountPercent || 0))) / 100).toLocaleString()}</span>
                    {(item.discountPercent || 0) > 0 && <span className="text-[10px] text-red-500 line-through">₹{item.price.toLocaleString()}</span>}
                  </div>
                  
                  <div className="space-y-2">
                    <button 
                      onClick={() => moveToCart(item)}
                      className="w-full py-2 bg-luxury-black text-white text-[9px] uppercase tracking-widest font-bold hover:bg-luxury-gold hover:text-luxury-black transition-colors flex items-center justify-center gap-2"
                    >
                      <ShoppingBag size={12} /> Add to Bag
                    </button>
                    <button 
                      onClick={() => buyNow(item)}
                      className="w-full py-2 border border-luxury-black text-luxury-black text-[9px] uppercase tracking-widest font-bold hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                    >
                      Buy Now <ArrowRight size={12} />
                    </button>
                  </div>
                </th>
              ))}
              {Array.from({ length: Math.max(0, 4 - compareList.length) }).map((_, i) => (
                <th key={`empty-${i}`} className="p-4 bg-gray-50/50 border-b border-gray-100 w-64 text-center align-middle">
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2">
                    <div className="h-12 w-12 rounded-full border border-dashed border-gray-300 flex items-center justify-center">
                      <span className="text-xl">+</span>
                    </div>
                    <span className="text-[10px] tracking-widest uppercase">Add Product</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-sm">
            <tr>
              <td className="p-4 border-b border-gray-100 font-semibold text-gray-800 text-xs">Brand</td>
              {compareList.map(item => <td key={item.id} className="p-4 border-b border-gray-100 text-gray-600 capitalize">{item.brand || "Woven Banaras"}</td>)}
              {Array.from({ length: Math.max(0, 4 - compareList.length) }).map((_, i) => <td key={`empty-b-${i}`} className="border-b border-gray-100 bg-gray-50/50"></td>)}
            </tr>
            <tr>
              <td className="p-4 border-b border-gray-100 font-semibold text-gray-800 text-xs">Fabric / Material</td>
              {compareList.map(item => <td key={item.id} className="p-4 border-b border-gray-100 text-gray-600 capitalize">{item.fabric || "Premium Saree"}</td>)}
              {Array.from({ length: Math.max(0, 4 - compareList.length) }).map((_, i) => <td key={`empty-f-${i}`} className="border-b border-gray-100 bg-gray-50/50"></td>)}
            </tr>
            <tr>
              <td className="p-4 border-b border-gray-100 font-semibold text-gray-800 text-xs">Category</td>
              {compareList.map(item => <td key={item.id} className="p-4 border-b border-gray-100 text-gray-600 capitalize">{item.category}</td>)}
              {Array.from({ length: Math.max(0, 4 - compareList.length) }).map((_, i) => <td key={`empty-c-${i}`} className="border-b border-gray-100 bg-gray-50/50"></td>)}
            </tr>
            <tr>
              <td className="p-4 border-b border-gray-100 font-semibold text-gray-800 text-xs">Color</td>
              {compareList.map(item => (
                <td key={item.id} className="p-4 border-b border-gray-100 text-gray-600">
                  <div className="flex gap-2 flex-wrap">
                    {item.colors.map(c => (
                      <span key={c.name} className="flex items-center gap-1 text-[10px] bg-gray-100 px-2 py-1 rounded">
                        <span className="w-2 h-2 rounded-full border border-gray-300" style={{ backgroundColor: c.hex }}></span>
                        {c.name}
                      </span>
                    ))}
                  </div>
                </td>
              ))}
              {Array.from({ length: Math.max(0, 4 - compareList.length) }).map((_, i) => <td key={`empty-co-${i}`} className="border-b border-gray-100 bg-gray-50/50"></td>)}
            </tr>
            <tr>
              <td className="p-4 border-b border-gray-100 font-semibold text-gray-800 text-xs">Availability</td>
              {compareList.map(item => (
                <td key={item.id} className="p-4 border-b border-gray-100 text-gray-600">
                  {item.stock > 0 ? <span className="text-green-600 text-[10px] font-bold uppercase tracking-widest">In Stock ({item.stock})</span> : <span className="text-red-500 text-[10px] font-bold uppercase tracking-widest">Out of Stock</span>}
                </td>
              ))}
              {Array.from({ length: Math.max(0, 4 - compareList.length) }).map((_, i) => <td key={`empty-a-${i}`} className="border-b border-gray-100 bg-gray-50/50"></td>)}
            </tr>
            <tr>
              <td className="p-4 border-b border-gray-100 font-semibold text-gray-800 text-xs">SKU</td>
              {compareList.map(item => <td key={item.id} className="p-4 border-b border-gray-100 font-mono text-gray-500 text-xs">{item.sku}</td>)}
              {Array.from({ length: Math.max(0, 4 - compareList.length) }).map((_, i) => <td key={`empty-sku-${i}`} className="border-b border-gray-100 bg-gray-50/50"></td>)}
            </tr>
            <tr>
              <td className="p-4 border-b border-gray-100 font-semibold text-gray-800 text-xs align-top">Description</td>
              {compareList.map(item => (
                <td key={item.id} className="p-4 border-b border-gray-100 text-gray-600 text-xs leading-relaxed align-top">
                  <p className="line-clamp-4">{item.description}</p>
                </td>
              ))}
              {Array.from({ length: Math.max(0, 4 - compareList.length) }).map((_, i) => <td key={`empty-d-${i}`} className="border-b border-gray-100 bg-gray-50/50"></td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
