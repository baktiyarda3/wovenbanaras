import React, { useState } from "react";
import { cmsService } from "../../../../core/services/cmsService";
import { Save } from "lucide-react";
import { HomepageBanner } from "../../../../types";

interface Props {
  initialData: HomepageBanner | null;
}

export const BannerEditor: React.FC<Props> = ({ initialData }) => {
  const [data, setData] = useState<any>(initialData || { 
    id: "banner", imageUrl: "", heading: "", description: "", buttonText: "", buttonUrl: "", enabled: true
  });

  const handleSave = async () => {
    await cmsService.setCMSDoc("cms_homepage", "banner", data);
    alert("Saved!");
  };

  return (
    <div className="bg-white p-6 rounded shadow border">
      <h3 className="text-lg font-semibold mb-4">Promotional Banner</h3>
      <input 
        className="border p-2 w-full mb-2" 
        value={data.heading} 
        onChange={(e) => setData(prev => ({...prev, heading: e.target.value}))}
        placeholder="Heading"
      />
      <button 
        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded mt-4"
        onClick={handleSave}
      >
        <Save size={18} />
        Save Banner
      </button>
    </div>
  );
};
