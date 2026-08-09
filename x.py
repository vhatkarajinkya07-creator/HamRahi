import sys

def solve():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
        
    R = int(input_data[0])
    t = int(input_data[1])
    L = int(input_data[2])

    if t == 1:
        min_l = max(1, R)
        if min_l <= L:
            print((L - min_l + 1) * L)
        else:
            print(0)
        return

    def floor_div(a, b):
        return a // b

    def ceil_div(a, b):
        return -(-a // b)

    D_min = max(1, ceil_div(R - L, t - 1))
    D_max = min(L - 1, floor_div(R - 2, t - 1))

    if D_min > D_max:
        print(0)
        return

    pts = [D_min, D_max + 1]
    
    if t > 2:
        pts.append(ceil_div(R - L - 1, t - 2))
    pts.append(floor_div(R - 1, t) + 1)

    valid_pts = sorted(list(set(p for p in pts if D_min <= p <= D_max + 1)))
    total_ways = 0

    for i in range(len(valid_pts) - 1):
        P_start = valid_pts[i]
        P_end = valid_pts[i + 1] - 1
        if P_start > P_end:
            continue

        test_d = P_start

        def get_A(x):
            if (t - 2) * test_d >= R - L - 1:
                return R - 1 - (t - 1) * x
            else:
                return L - x

        def get_B(x):
            if t * test_d <= R - 1:
                return R - t * x
            else:
                return 1

        W1 = get_A(P_start) - get_B(P_start) + 1
        W2 = get_A(P_end) - get_B(P_end) + 1

        N = P_end - P_start + 1
        total_ways += N * (W1 + W2) // 2

    print(total_ways)

if __name__ == '__main__':
    solve()