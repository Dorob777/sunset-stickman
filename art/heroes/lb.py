from fr import *
from multiprocessing import Pool
def f(i):
    R=labels(i);return i,{k:[round(float(v[0]),2)]+[int(q) for q in v[1:]] for k,v in R.items()}
if __name__=='__main__':
    D={}
    with Pool(4) as p:
        for i,R in p.imap(f,range(24)):D[i]=R;print(i,' '.join(f"{k[:4]}{v[0]}@{v[1]},{v[2]}" for k,v in R.items()))
    json.dump(D,open('lab.json','w'))
