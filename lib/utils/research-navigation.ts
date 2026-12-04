/** Guard mounted academic forms without storing private drafts or retrying writes. */
export function confirmResearchNavigation(root: ParentNode = document, additionalDrafts = false) {
    if (root.querySelector('[data-research-pending="true"]')) {
        window.alert("Please wait for the current request before leaving."); return false;
    }
    if (!(additionalDrafts || root.querySelector('[data-research-dirty="true"]'))) return true;
    if (!window.confirm("Discard unsaved research changes or message drafts and leave?")) return false;
    document.dispatchEvent(new Event("thesishs:discard-research"));
    return true;
}
