---
title: "libpcap TCP 패킷 스니퍼"
date: 2026-06-29
category: dev
tags: [c, libpcap, network, wsl]
summary: TCP 패킷의 MAC, IP, 포트, HTTP 메시지를 출력하는 스니퍼.
repo: https://github.com/mallangmollangquokka/Network
links:
  - label: "네이버 블로그: Pcap Programming - Packet Sniffing"
    href: https://blog.naver.com/suj050611/224330847548
---

ICMP만 잡고 IP 주소까지만 출력하는 예제 `sniff_improved.c`를 고쳐서, TCP 패킷에서 아래 네 가지를 출력하게 만들었다.

- Ethernet 헤더의 출발지, 도착지 MAC
- IP 헤더의 출발지, 도착지 IP
- TCP 헤더의 출발지, 도착지 포트
- HTTP 메시지(TCP 페이로드)

## 기본 구조

```c
handle = pcap_open_live("eth0", BUFSIZ, 1, 1000, errbuf);  // 네트워크 카드 열기
pcap_compile(handle, &fp, filter_exp, 0, net);
pcap_setfilter(handle, &fp);                               // 잡을 패킷 필터
pcap_loop(handle, -1, got_packet, NULL);                   // 잡힐 때마다 got_packet 호출
```

먼저 `ip link`로 확인해 보니 WSL 인터페이스 이름이 `enp0s3`가 아니라 `eth0`이어서 바꿨다. 필터도 `"icmp"`에서 `"tcp"`로 바꿨다. 스니핑은 sudo 권한이 있어야 하고, 다른 터미널에서 `curl`을 보내면 패킷이 잡힌다.

## 계층별 헤더 파싱

MAC 주소는 Ethernet 헤더가 항상 14바이트라 `eth` 포인터에서 꺼내면 된다. 출력해 보니 `00:15:5d`로 시작했는데, Microsoft Hyper-V(WSL 가상 네트워크)가 쓰는 대역이다.

TCP 헤더를 찾으려면 IP 헤더를 건너뛰어야 하는데 IP 헤더 길이는 20~60바이트로 가변이다. `iph_ihl`에 5가 들어 있는데 이건 4바이트 단위 개수라서 실제 길이는 20바이트다.

```c
int ip_header_len = ip->iph_ihl * 4;
struct tcpheader *tcp = (struct tcpheader *)((u_char *)ip + ip_header_len);
printf("   Src Port: %d\n", ntohs(tcp->tcp_sport));
```

서버로 보내는 패킷은 `Src Port: 55816 / Dst Port: 80`, 돌아오는 패킷은 반대로 찍혔다. 55816은 운영체제가 정한 임시 포트다.

HTTP 메시지도 같은 방식으로 TCP 헤더 길이만큼 건너뛰면 나온다. TCP 헤더 길이는 1바이트 안에 다른 정보와 같이 들어 있어서 상위 4비트만 꺼내 4를 곱한다.

```c
#define TH_OFF(th) (((th)->tcp_offx2 & 0xf0) >> 4)

int tcp_header_len = TH_OFF(tcp) * 4;
// HTTP 시작 = packet + 14 + ip_header_len + tcp_header_len
```

페이로드에는 글자가 아닌 바이트도 섞여 있어서 32~126 범위만 출력하고 나머지는 `.`으로 바꿨다. 실행하면 `HTTP/1.1 200 OK`, `Server: cloudflare` 같은 응답 헤더와 example.com의 HTML이 보인다.

![스니퍼 출력](/images/posts/sniffer-http-output.png)
*example.com 응답의 TCP 헤더와 HTTP 메시지 출력*

## 실행

```bash
gcc newsniff.c -o newsniff -lpcap
sudo ./newsniff
```

UDP는 다루지 않는다.
