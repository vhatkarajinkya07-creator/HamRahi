import { useNavigate } from "react-router-dom";
import { useRef, useState } from "react";
import * as htmlToImage from "html-to-image";

export default function UserCard({ user }) {
  const cardRef = useRef(null);
  const navigate = useNavigate();
  const [isDownloading, setIsDownloading] = useState(false);

  if (!user) return null;

  const initial = (user.name || user.username || "T").charAt(0).toUpperCase();
  const licenseNo = 'TTC' + (user._id || user.username || '6252021').slice(-8).toUpperCase();

  // Create stars array for top and bottom border
  const renderStars = () => (
    <div className="flex justify-between w-full px-1 text-black/80 text-[7px] sm:text-[8px]">
      {[...Array(14)].map((_, i) => (
        <span key={i}>★</span>
      ))}
    </div>
  );

  const dateOfIssue = new Date().toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
  
  const placeOfIssue = (user.location || user.country) 
    ? [user.location, user.country].filter(Boolean).join(", ") 
    : "Dehradun";
    
  let profilePicSrc = typeof user.profilePicture === 'string' ? user.profilePicture : user.profilePicture?.url;
  // Cache busting ensures the browser fetches the image fresh with CORS headers
  if (profilePicSrc && !profilePicSrc.includes('?')) {
    profilePicSrc += `?cb=${Date.now()}`;
  }

  const handleDownload = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!cardRef.current || isDownloading) return;
    
    setIsDownloading(true);
    try {
      const filter = (node) => {
        // Exclude the download button from the captured image
        return !node.classList?.contains('download-btn-exclude');
      };

      const url = await htmlToImage.toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#EBE3C8',
        filter: filter
      });
      const link = document.createElement("a");
      link.download = `${user.username || "traveler"}_license.png`;
      link.href = url;
      link.click();
    } catch (err) {
      console.error("Failed to generate image:", err);
      alert("Oops! Could not download the card. Sometimes this happens due to image loading restrictions.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCardClick = (e) => {
    // Prevent navigation if we clicked the download button
    if (e.target.closest('button')) return;
    navigate(`/user/${user.username}`);
  };

  return (
    <div 
      ref={cardRef}
      onClick={handleCardClick}
      className="group relative flex flex-col w-full max-w-md mx-auto overflow-hidden rounded-xl bg-[#EBE3C8] px-2 py-1.5 shadow-sm border-[3px] border-black text-black transition-transform hover:-translate-y-1 cursor-pointer"
    >
      
      {/* Container for capturing image */}
      <div className="relative w-full h-full bg-[#EBE3C8] flex flex-col rounded-xl overflow-hidden p-0.5 z-10">
        
        {/* Top Stars */}
        {renderStars()}

        <div className="flex flex-row gap-2.5 px-2 py-1 relative z-10 font-['Courier_Prime',monospace] font-bold">
           
           {/* Left: Passport Photo */}
           <div className="shrink-0 flex flex-col items-center justify-start mt-0.5 sm:mt-1 relative z-20">
              <div className="p-0 border-2 border-black bg-white transform group-hover:rotate-1 transition-transform duration-300 w-[90px] h-[120px] sm:w-[110px] sm:h-[145px] shadow-sm relative overflow-hidden">
                {profilePicSrc ? (
                  <img
                    src={profilePicSrc}
                    alt={user.name || user.username}
                    className="w-full h-full object-cover filter contrast-125 saturate-[0.8]"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-300 text-black shadow-sm font-black text-4xl">
                    {initial}
                  </div>
                )}
              </div>
              <div className="mt-1 text-[5px] sm:text-[6px] uppercase tracking-tighter text-black/80 font-serif whitespace-nowrap">
                Photograph of Authorized traveler
              </div>
              
              {/* Badges (Passport Stamp Style) */}
              {user.badgesCount > 0 && (
                <div className="mt-3 flex -space-x-3 sm:-space-x-4 pointer-events-none">
                  {[...Array(Math.min(user.badgesCount, 3))].map((_, i) => {
                    const styles = [
                      'border-red-600/70 text-red-600/80 -rotate-[15deg] border-[1.5px]',
                      'border-blue-700/70 text-blue-700/80 rotate-[10deg] border-dashed border-[2px]',
                      'border-amber-600/70 text-amber-600/80 -rotate-6 border-[1.5px]'
                    ];
                    const icons = [
                      'pi-globe',
                      'pi-compass',
                      'pi-map-marker'
                    ];
                    const texts = [
                      ['ENTRY', '03-11'],
                      ['VISITED', 'HRHI'],
                      ['APPROVED', '2026']
                    ];
                    return (
                      <div 
                        key={i}
                        className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full ${styles[i % 3]} p-[2px] flex items-center justify-center mix-blend-multiply bg-transparent`}
                      >
                        <div className="w-full h-full rounded-full border border-current flex flex-col items-center justify-center">
                          <div className="text-[4.5px] sm:text-[5px] font-black uppercase tracking-widest leading-none">{texts[i % 3][0]}</div>
                          <i className={`pi ${icons[i % 3]} text-[10px] sm:text-xs opacity-90 my-[2px]`} />
                          <div className="text-[4.5px] sm:text-[5px] font-black uppercase tracking-widest leading-none">{texts[i % 3][1]}</div>
                        </div>
                      </div>
                    );
                  })}
                  {user.badgesCount > 3 && (
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-black/70 text-black/80 rotate-[20deg] border-[1.5px] p-[2px] flex items-center justify-center mix-blend-multiply bg-transparent z-10">
                      <div className="w-full h-full rounded-full border border-current flex flex-col items-center justify-center">
                        <div className="text-[4.5px] sm:text-[5px] font-black uppercase tracking-widest leading-none">MORE</div>
                        <div className="text-[10px] sm:text-xs font-black my-[2px]">+{user.badgesCount - 3}</div>
                        <div className="text-[4.5px] sm:text-[5px] font-black uppercase tracking-widest leading-none">STAMPS</div>
                      </div>
                    </div>
                  )}
                </div>
              )}
           </div>

           {/* Right: License Details */}
           <div className="flex-1 flex flex-col min-w-0">
              <div className="text-right w-full mb-1">
                <div className="text-[7px] sm:text-[8px] tracking-widest uppercase mb-0">PERMANENT LICENSE OF TRAVEL</div>
                <div className="text-[11px] sm:text-sm font-black mt-0">NO. {licenseNo}</div>
              </div>

              <div className="space-y-1 text-[7px] sm:text-[9px] mt-0.5 relative z-20 leading-none">
                 {/* Background removed */}

                 <div className="flex items-end gap-2 relative z-10 w-full overflow-hidden">
                    <span className="shrink-0 whitespace-pre">Issued to</span>
                    <span className="font-['Caveat',cursive] text-sm sm:text-base leading-none pt-1 sm:pt-1.5 -mb-0.5 flex-1 truncate">
                      {user.name || "Traveler"}
                    </span>
                 </div>
                 <div className="flex items-end gap-2 relative z-10 w-full overflow-hidden">
                    <span className="shrink-0 whitespace-pre">Handle</span>
                    <span className="font-['Caveat',cursive] text-sm sm:text-base leading-none pt-1 sm:pt-1.5 -mb-0.5 flex-1 truncate">
                      @{user.username}
                    </span>
                 </div>
                 <div className="flex items-end gap-2 relative z-10 w-full overflow-hidden">
                    <span className="shrink-0 whitespace-pre">Origin</span>
                    <span className="font-['Caveat',cursive] text-sm sm:text-base leading-none pt-1 sm:pt-1.5 -mb-0.5 flex-1 truncate">
                      {placeOfIssue}
                    </span>
                 </div>
                 <div className="flex items-end gap-2 relative z-10 w-full overflow-hidden">
                    <span className="shrink-0 whitespace-pre">Date of issue</span>
                    <span className="font-['Caveat',cursive] text-sm sm:text-base leading-none pt-1 sm:pt-1.5 -mb-0.5 flex-1 truncate">
                      {dateOfIssue}
                    </span>
                 </div>
              </div>

              <div className="mt-1.5 sm:mt-2 text-center z-10 relative">
                 <div className="text-[6px] sm:text-[7px] tracking-widest uppercase mb-0.5 font-black">LICENSE OF TRAVEL</div>
                 <p className="text-[6px] sm:text-[7px] leading-tight text-center font-medium">
                   This is to Certify that the person named above is permitted to travel freely.
                 </p>
              </div>
              
              <div className="mt-1 text-center z-10 relative">
                 <div className="text-[5.5px] sm:text-[6px] tracking-widest uppercase font-bold mb-0.5">IMPORTANT</div>
                 <p className="text-[5px] sm:text-[6px] leading-tight text-center font-medium">
                   The holder composed all journeys within the attached record, unless stated otherwise.
                 </p>
              </div>

              <div className="mt-auto pt-1 flex flex-col items-end z-10 relative">
                 <div className="font-['Caveat',cursive] text-base sm:text-lg leading-none">
                   {user.name || user.username || "Traveler"}
                 </div>
                 <div className="border-t border-black border-dashed mt-0.5 pt-0.5 text-[6px] sm:text-[7px] tracking-widest font-serif italic pr-0.5">
                   Signature of Authorized traveler
                 </div>
              </div>
           </div>
        </div>
        
        {/* Bottom Stars */}
        <div className="mt-0 pb-0.5">
          {renderStars()}
        </div>

        {/* Side stars for full border effect */}
        <div className="absolute left-1 sm:left-1.5 top-5 bottom-5 flex flex-col justify-between text-black/80 text-[7px] sm:text-[8px] pointer-events-none">
           {[...Array(9)].map((_, i) => (
             <span key={i}>★</span>
           ))}
        </div>
        <div className="absolute right-1 sm:right-1.5 top-5 bottom-5 flex flex-col justify-between text-black/80 text-[7px] sm:text-[8px] pointer-events-none">
           {[...Array(9)].map((_, i) => (
             <span key={i}>★</span>
           ))}
        </div>
      </div>

      {/* Download Button */}
      <button 
        onClick={handleDownload}
        disabled={isDownloading}
        className={`download-btn-exclude absolute top-2 right-2 z-50 p-1.5 sm:p-2 rounded-md bg-white/70 hover:bg-white border-[1.5px] border-black text-black transition-colors opacity-0 group-hover:opacity-100 shadow-sm ${isDownloading ? 'cursor-wait opacity-100' : ''}`}
      >
        {isDownloading ? (
          <i className="pi pi-spinner pi-spin text-[10px] sm:text-xs"></i>
        ) : (
          <i className="pi pi-download text-[10px] sm:text-xs"></i>
        )}
      </button>
    </div>
  );
}
