/* INDEX Benchmark 0.4.0: static, local execution only. */
(function(root){'use strict';
 const loopback=l=>['127.0.0.1','localhost','[::1]'].includes(l.hostname)&&['http:','https:'].includes(l.protocol);
 const allowed=l=>loopback(l)||(l.protocol==='https:'&&l.hostname==='beerbelgio.github.io'&&l.pathname.startsWith('/index-html/'));
 root.IndexBenchmarkPolicy={loopback,allowed};
})(globalThis);
