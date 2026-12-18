import React, { useState } from "react";
import { cmsService } from "../../../../core/services/cmsService";
import { Save } from "lucide-react";
import { HomepageHero } from "../../../../types";

interface Props {
  initialData: HomepageHero | null;
}

export const HeroEditor: React.FC<Props> = ({ initialData }) => {
  const [data, setData] = useState<HomepageHero>(initialData || { 
    id: "hero", title: "", subtitle: "", buttonText: "", buttonUrl: "", desktopImageUrl: "", mobileImageUrl: "", enabled: true, updatedAt: ""
  });

  const handleSave = async () => {
    await cmsService.setCMSDoc("cms_homepage", "hero", data);
    alert("Saved!");
  };

  return (
    <div className="bg-white p-6 rounded shadow border">
      <h3 className="text-lg font-semibold mb-4">Hero Banner</h3>
      <input 
        className="border p-2 w-full mb-2" 
        value={data.title} 
        onChange={(e) => setData(prev => ({...prev, title: e.target.value}))}
        placeholder="Title"
      />
      <input 
        className="border p-2 w-full mb-2" 
        value={data.subtitle} 
        onChange={(e) => setData(prev => ({...prev, subtitle: e.target.value}))}
        placeholder="Subtitle"
      />
      <button 
        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded mt-4"
        onClick={handleSave}
      >
        <Save size={18} />
        Save Hero Banner
      </button>
    </div>
  );
};
