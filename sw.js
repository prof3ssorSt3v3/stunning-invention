//The service worker
const version = 4;
const cacheName = `FridayCache-${version}`;
const cacheOtherName = `FridayOtherCache-${version}`;

// registered => install => activate => running
const cacheList = [
  './',
  './index.html',
  './js/main.js',
  './css/main.css',
  'https://fonts.googleapis.com/css2?family=Noto+Sans+Mono:wght@100..900&family=Noto+Sans:ital,wght@0,100..900;1,100..900&family=Noto+Serif:ital,wght@0,100..900;1,100..900&display=swap',
];

self.addEventListener('install', (ev) => {
  //add default files to cache
  console.log('install');
  ev.waitUntil(
    caches.open(cacheName).then((cache) => {
      //cache is open and ready for files
      //downloads and saves all the files listed in cacheList
      cache.addAll(cacheList).catch((err) => {
        console.warn('PROBLEM IN THE CACHE LIST');
      });
    }),
  );
});

self.addEventListener('activate', (ev) => {
  //delete the old versions of the cache(s)
  console.log('activate');
  ev.waitUntil(
    caches.keys().then((keys) => {
      keys
        .filter((key) => {
          if (key != cacheName && key != cacheOtherName) {
            return true; //delete any names that don't match our current ones
          }
        })
        .map((key) => {
          //the list of things that I want to delete...
          caches.delete(key); //trigger the async delete method
        });
    }),
  );
});

self.addEventListener('fetch', (ev) => {
  //handle ALL requests from browser and it's JS files
  const getResponse = (ev) => {
    console.log('fetch', ev.request.url);
    const mode = ev.request.mode; // navigate, cors, no-cors
    const isHTMLPage = ev.request.mode === 'navigate';
    const destination = ev.request.destination; //destination property
    const isForHTML = destination == '' ? false : true; //request came from HTML element
    const method = ev.request.method; //get the HTTP method
    const url = new URL(ev.request.url); //turn the url string into a URL object
    const queryString = new URLSearchParams(url.search); //turn query string into an Object
    let isOnline = navigator.onLine;
    //determine if the browser is currently offline
    //the isOnline variable can be global
    if (isOnline) {
      // isOnline = await isConnected(); //optionally add this
    }
    const isImage =
      url.pathname.includes('.png') ||
      url.pathname.includes('.jpg') ||
      url.pathname.includes('.svg') ||
      url.pathname.includes('.gif') ||
      url.pathname.includes('.webp') ||
      url.pathname.includes('.avif') ||
      url.pathname.includes('.jpeg') ||
      url.hostname.includes('some.external.image.site'); //check file extension or location
    const selfLocation = new URL(self.location);
    //determine if the requested file is from the same origin as your website
    const isRemote = selfLocation.origin !== url.origin;

    //NOW ... make our decisions and return a Response object...
    if (isOnline) {
      console.log(isOnline);
      return staleWhileRevalidate(ev, cacheName);
    } else {
      //browser is offline
      return cacheOnly(ev);
    }
    //function must ALWAYS return a Response object
  };
  ev.respondWith(getResponse(ev));
});

async function cacheOnly(ev) {
  //only the response from the cache
  const cached = await caches.match(ev.request);
  return cached || new Response(null, { status: 404 });
}

async function isConnected() {
  //can only be called from INSIDE an ev.respondWith()
  const maxWait = 2000; //if it takes more than x milliseconds
  if (!navigator.onLine) return false; //immediate response if offline
  //exit if already known to be offline
  let req = new Request('https://dummyjson.com/', {
    method: 'HEAD',
  });
  let t1 = performance.now();
  return await fetch(req)
    .then((response) => {
      let t2 = performance.now();
      let timeDiff = t2 - t1;
      console.log({ timeDiff });
      if (!response.ok || timeDiff > maxWait) throw new Error('offline');
      return true; //true if navigator online and the HEAD request worked
    })
    .catch((err) => {
      return false; //the fetch failed or the response was not valid
    });
}

self.addEventListener('message', (ev) => {
  //message received from browser ev.data
});

function cacheThenNetwork(ev) {
  //look in the cache first... if not there then fetch
  return caches.match(ev.request).then((cacheResponse) => {
    //cacheResponse is undefined if there was no match in the cache
    if (cacheResponse) return cacheResponse;
    //if cacheResponse is undefined... code continues
    return fetch(ev.request);
    //This will fail if offline
  });
}
async function staleWhileRevalidate(ev, _cacheName = cacheName) {
  const cacheResponse = await caches.match(ev.request);

  const fetchPromise = fetch(ev.request)
    .then(async (response) => {
      if ((response && response.status === 0) || response.ok) {
        const cache = await caches.open(_cacheName);
        cache.put(ev.request, response.clone());
      }
      return response;
    })
    .catch(() => null); // swallow network errors

  return cacheResponse || (await fetchPromise) || new Response(null, { status: 404 });
}
