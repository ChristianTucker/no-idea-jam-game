package transport

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/hex"
	"math/big"
	"net"
	"time"
)

// CertInfo holds a TLS certificate and its SHA-256 hash.
type CertInfo struct {
	TLSCert  tls.Certificate
	CertHash string // hex-encoded SHA-256 of the DER certificate
}

// GenerateSelfSignedCert creates a self-signed ECDSA P-256 certificate
// valid for 14 days (the maximum allowed by browsers for WebTransport
// serverCertificateHashes).
func GenerateSelfSignedCert() (*CertInfo, error) {
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return nil, err
	}

	serial, err := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 128))
	if err != nil {
		return nil, err
	}

	now := time.Now()
	template := &x509.Certificate{
		SerialNumber: serial,
		Subject:      pkix.Name{CommonName: "vibejam-dev"},
		NotBefore:    now,
		NotAfter:     now.Add(14 * 24 * time.Hour), // 14 days max for WebTransport
		KeyUsage:     x509.KeyUsageDigitalSignature,
		ExtKeyUsage:  []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
		DNSNames:     []string{"localhost"},
		IPAddresses:  []net.IP{net.IPv4(127, 0, 0, 1), net.IPv6loopback},
	}

	certDER, err := x509.CreateCertificate(rand.Reader, template, template, &key.PublicKey, key)
	if err != nil {
		return nil, err
	}

	hash := sha256.Sum256(certDER)

	return &CertInfo{
		TLSCert: tls.Certificate{
			Certificate: [][]byte{certDER},
			PrivateKey:  key,
		},
		CertHash: hex.EncodeToString(hash[:]),
	}, nil
}
