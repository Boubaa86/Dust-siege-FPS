#include "warworld/asset_workbench.hpp"
#include <cassert>
#include <stdexcept>
using namespace titan::workbench;
static bool fails(auto&& fn){try{fn();}catch(const std::runtime_error&){return true;}return false;}
static LibraryAsset asset(std::string id,std::string name){
 auto tags=id=="body"?std::vector<std::string>{"soldier","human"}:std::vector<std::string>{"equipment"};
 return {id,name,"Assets/"+id+".glb",std::string(64,'a'),"glb","CC-BY-4.0","Original asset","Characters",tags,1000,500,120000};
}
int main(){
 AssetLibrary lib; lib.add(asset("body","Soldier body")); lib.add(asset("helmet","Combat helmet"));
 assert(lib.entries().size()==2); assert(lib.search("soldier").size()==1); assert(lib.find("body"));
 assert(fails([&]{lib.add(asset("body","Duplicate"));}));
 CharacterPreset c{"char-1","Scout","body",{{"head","helmet"}},{}};
 c.validate(lib); c.parts.push_back({"head","helmet"}); assert(fails([&]{c.validate(lib);}));
 c.parts={{"head","missing"}}; assert(fails([&]{c.validate(lib);}));
 titan::assets::ImportedMesh m; m.positions={0,0,0,1,0,0,0,1,0}; m.indices={0,1,2};
 auto report=analyze_mesh(m); assert(report.vertices==3&&report.triangles==1&&report.has_bounds);
 m.indices={0,0,2}; assert(analyze_mesh(m).degenerate_triangles==1);
 MarketplaceListing listing{"listing-1","body","seller-1","CC-BY-4.0",0,false};
 listing.validate_for_publication(*lib.find("body"));
 listing.license_id="All-rights-reserved"; assert(fails([&]{listing.validate_for_publication(*lib.find("body"));}));
 return 0;
}
