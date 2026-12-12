const canonicalOrigin = "https://inchiscm.com";

const worker = {
  fetch(request) {
    const incoming = new URL(request.url);
    const canonical = new URL(canonicalOrigin);
    canonical.pathname = incoming.pathname;
    canonical.search = incoming.search;
    return Response.redirect(canonical, 301);
  },
};

export default worker;
