#include "warworld/module_graph.hpp"

#include <cassert>
#include <string>
#include <vector>

int main() {
    using titan::ModuleDescriptor;
    using titan::ModuleGraph;

    const auto ordered = ModuleGraph::resolve({
        {"Editor", {"Renderer", "Assets"}},
        {"Renderer", {"Core"}},
        {"Assets", {"Core"}},
        {"Core", {}}
    });
    assert(ordered);
    assert(ordered.order.size() == 4);
    assert(ordered.order.front() == "Core");
    assert(ordered.order.back() == "Editor");

    const auto missing = ModuleGraph::resolve({
        {"Renderer", {"Platform"}}
    });
    assert(!missing);
    assert(missing.error.find("missing module") != std::string::npos);

    const auto cycle = ModuleGraph::resolve({
        {"Core", {"Renderer"}},
        {"Renderer", {"Core"}}
    });
    assert(!cycle);
    assert(cycle.error.find("cycle") != std::string::npos);

    const auto duplicate = ModuleGraph::resolve({
        {"Core", {}},
        {"Core", {}}
    });
    assert(!duplicate);
    assert(duplicate.error.find("Duplicate") != std::string::npos);

    const auto self = ModuleGraph::resolve({
        {"Core", {"Core"}}
    });
    assert(!self);
    assert(self.error.find("itself") != std::string::npos);
    return 0;
}
