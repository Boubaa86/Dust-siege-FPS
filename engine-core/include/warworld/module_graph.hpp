#pragma once

#include <algorithm>
#include <functional>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

namespace titan {

struct ModuleDescriptor {
    std::string id;
    std::vector<std::string> dependencies;
};

struct ModuleOrderResult {
    std::vector<std::string> order;
    std::string error;

    [[nodiscard]] explicit operator bool() const noexcept {
        return error.empty();
    }
};

// Deterministic dependency resolver for Titan's module startup graph.
// It validates the complete graph before any module is initialized.
class ModuleGraph {
public:
    [[nodiscard]] static ModuleOrderResult resolve(
        const std::vector<ModuleDescriptor>& modules) {
        std::unordered_map<std::string, const ModuleDescriptor*> by_id;
        by_id.reserve(modules.size());

        for (const auto& module : modules) {
            if (module.id.empty()) {
                return {{}, "Module identifier cannot be empty"};
            }
            if (!by_id.emplace(module.id, &module).second) {
                return {{}, "Duplicate module identifier: " + module.id};
            }
        }

        for (const auto& module : modules) {
            for (const auto& dependency : module.dependencies) {
                if (!by_id.contains(dependency)) {
                    return {{}, "Module '" + module.id +
                                    "' depends on missing module '" + dependency + "'"};
                }
                if (dependency == module.id) {
                    return {{}, "Module '" + module.id + "' cannot depend on itself"};
                }
            }
        }

        enum class Visit : unsigned char { unseen, visiting, complete };
        std::unordered_map<std::string, Visit> visits;
        visits.reserve(by_id.size());
        std::vector<std::string> stack;
        std::vector<std::string> order;
        order.reserve(modules.size());

        std::function<bool(const ModuleDescriptor&)> visit =
            [&](const ModuleDescriptor& module) -> bool {
                const auto state = visits[module.id];
                if (state == Visit::complete) return true;
                if (state == Visit::visiting) {
                    return false;
                }

                visits[module.id] = Visit::visiting;
                stack.push_back(module.id);
                for (const auto& dependency : module.dependencies) {
                    if (!visit(*by_id.at(dependency))) {
                        if (visits[dependency] == Visit::visiting) {
                            std::string cycle;
                            const auto begin = std::find(stack.begin(), stack.end(), dependency);
                            for (auto it = begin; it != stack.end(); ++it) {
                                if (!cycle.empty()) cycle += " -> ";
                                cycle += *it;
                            }
                            cycle += " -> " + dependency;
                            error_ = "Module dependency cycle: " + cycle;
                        }
                        return false;
                    }
                }
                stack.pop_back();
                visits[module.id] = Visit::complete;
                order.push_back(module.id);
                return true;
            };

        error_.clear();
        for (const auto& module : modules) {
            if (!visit(module)) {
                return {{}, error_.empty() ? "Invalid module dependency graph" : error_};
            }
        }
        return {std::move(order), {}};
    }

private:
    inline static thread_local std::string error_;
};

} // namespace titan
