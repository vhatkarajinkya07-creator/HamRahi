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

  // Stars arrays directly rendered absolutely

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
      className="group relative flex flex-col w-full max-w-md aspect-[1.45/1] mx-auto overflow-hidden rounded-xl bg-gradient-to-br from-[#F5F0DF] via-[#EBE3C8] to-[#D8CB9D] hover:from-[#EBE3C8] hover:via-[#D8CB9D] hover:to-[#F5F0DF] transition-all duration-700 ease-in-out px-2 py-1.5 shadow-md hover:shadow-xl border-[3px] border-black text-black hover-wiggle cursor-pointer"
    >
      
      {/* Container for capturing image */}
      <div className="relative w-full h-full bg-transparent flex flex-col rounded-xl p-0.5 z-10">
        
        {/* Top Stars */}
        <div className="absolute top-1 sm:top-1.5 left-2 right-2 flex justify-between text-black/80 text-[7px] sm:text-[8px] pointer-events-none z-0">
           {[...Array(14)].map((_, i) => (
             <span key={i}>★</span>
           ))}
        </div>

        <div className="flex flex-row gap-2.5 px-4 sm:px-5 py-2 relative z-10 font-['Courier_Prime',monospace] font-bold flex-1">
           
           {/* Left: Passport Photo & Badges */}
           <div className="shrink-0 flex flex-col items-center justify-start relative z-20 w-[30%] mt-6 sm:mt-8">
              <div className="p-0 bg-white transform group-hover:rotate-1 transition-transform duration-300 w-full aspect-[3/4] shadow-sm relative overflow-hidden shrink-0">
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
              <div className="mt-1.5 text-[4px] sm:text-[5px] uppercase tracking-tighter text-black/80 font-serif whitespace-nowrap text-center w-full">
                Photograph of Authorized traveler
              </div>
              
              {/* Badges (Passport Stamp Style) */}
              {user.badgesCount > 0 && (
                <div className="absolute bottom-0 -left-1 sm:bottom-1 sm:-left-2 flex -space-x-3 sm:-space-x-4 pointer-events-none z-40 opacity-95 scale-90 sm:scale-100 origin-bottom-left">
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
           <div className="flex-1 flex flex-col min-w-0 pl-1 py-0 h-full">
              <div className="text-right w-full mb-1 sm:mb-2 mt-3 sm:mt-5">
                <div className="text-[7px] sm:text-[9px] tracking-widest uppercase mb-0 text-black/80">HUMRAHI EXPLORER PASS</div>
                <div className="text-[11px] sm:text-[14px] font-black mt-0">NO. {licenseNo}</div>
              </div>

              <div className="space-y-0 text-[8px] sm:text-[10px] relative z-20 leading-none">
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

              <div className="text-center z-10 relative mt-1 sm:mt-1.5">
                 <div className="text-[7px] sm:text-[8px] tracking-widest uppercase mb-0.5 font-black">HUMRAHI EXPLORER PASS</div>
                 <p className="text-[7px] sm:text-[8px] leading-tight text-center font-medium">
                   This pass certifies the bearer as a verified explorer of the HumRahi network.
                 </p>
              </div>
              
              <div className="text-center z-10 relative mt-0.5 sm:mt-1">
                 <div className="text-[6.5px] sm:text-[7.5px] tracking-widest uppercase font-bold mb-0.5">IMPORTANT</div>
                 <p className="text-[6px] sm:text-[7px] leading-tight text-center font-medium">
                   The holder composed all journeys within the attached record, unless stated otherwise.
                 </p>
              </div>

              <div className="flex flex-col items-end z-10 relative mt-auto pt-0">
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
        <div className="absolute bottom-1 sm:bottom-1.5 left-2 right-2 flex justify-between text-black/80 text-[7px] sm:text-[8px] pointer-events-none z-0">
           {[...Array(14)].map((_, i) => (
             <span key={i}>★</span>
           ))}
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
