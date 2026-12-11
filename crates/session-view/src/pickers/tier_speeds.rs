//! shuv1337 fork: decode service-tier models ("gpt-6.2-sol-fast") from catalogs that omit explicit
//! speed metadata (servers without the `model_speeds` flag), so they fold into their base model as speeds.

use std::collections::{HashMap, HashSet};

use opencode_kit::model::{Model, ModelSpeed};
use serde_json::Value;

fn model_key(model: &Value) -> Option<(&str, &str)> {
    let provider = model["providerID"]
        .as_str()
        .or_else(|| model["provider"].as_str())?;
    Some((provider, model["id"].as_str()?))
}

pub(super) fn infer(models: &Value, speeds: &mut HashMap<Box<str>, ModelSpeed>) {
    let Some(models) = models.as_array() else {
        return;
    };
    let listed: HashSet<_> = models.iter().filter_map(model_key).collect();
    for model in models {
        let explicit = |speed: &Value| speed["base"].as_str().is_some_and(|b| !b.is_empty());
        if explicit(&model["experimental"]["speed"]) || explicit(&model["speed"]) {
            continue;
        }
        let Some((provider, id)) = model_key(model) else {
            continue;
        };
        let Some((base, suffix)) = id.rsplit_once('-') else {
            continue;
        };
        // The known models.dev service tiers (packages/core/src/models-dev.ts).
        if !matches!(
            suffix,
            "fast" | "ultrafast" | "priority" | "flex" | "standby"
        ) || !listed.contains(&(provider, base))
        {
            continue;
        }
        let has_tier = model["body"]["service_tier"]
            .as_str()
            .is_some_and(|tier| !tier.is_empty());
        if !has_tier && model["modelID"].as_str() != Some(base) {
            continue;
        }
        speeds
            .entry(format!("{provider}:{id}").into_boxed_str())
            .or_insert_with(|| ModelSpeed {
                base: base.to_owned(),
                id: suffix.to_owned(),
                faster: !matches!(suffix, "flex" | "standby"),
            });
    }
}

/// A base model shows whenever one of its speeds would: Desktop's newest-per-family default
/// (`shown_models`) can pick a tier that ties with or postdates its base, and a hidden base would
/// take the folded tier, and its speed menu, out of every list with it.
pub(super) fn show_bases(models: &mut [Model], speeds: &HashMap<Box<str>, ModelSpeed>) {
    let shown: HashSet<String> = models
        .iter()
        .filter(|m| !m.hidden())
        .filter_map(|m| speeds.get(m.key.as_ref()).map(|sp| format!("{}:{}", m.provider(), sp.base)))
        .collect();
    for m in models.iter_mut().filter(|m| m.hidden() && shown.contains(m.key.as_ref())) {
        m.set_hidden(false);
    }
}
