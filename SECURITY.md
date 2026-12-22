# Security

Run on a trusted local machine. The listener binds to IPv4 loopback, checks the Host header, limits requests and concurrent workers, sets a content security policy and serves an explicit file list. Other local processes can still read the API. Live requests expose your IP to external directories. Treat all listings and Steam targets as untrusted.

Keep data.json, logs and environment files private. Do not expose this development server through a tunnel or port forwarding. A public deployment needs a separate hardened service with HTTPS, trusted proxy configuration, per-client rate limits, bot protection, upstream traffic controls and monitoring. Review source permissions before redistributing any data.

Report vulnerabilities privately through GitHub private vulnerability reporting if enabled. Avoid public exploit details, logs or credentials. If unavailable, request a private contact in an issue without disclosing sensitive details.
