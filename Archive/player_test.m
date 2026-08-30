clc
clear all

[FileName_snd,PathName] = uigetfile('*.wav','Select the MATLAB code file','MultiSelect', 'on');
[mfk,fs]=wavread(FileName_snd);

tau_in=3.2; %time constant
note=[100:25:700];

freq_div = round((note./100)/2);
val2 = round(note.*(460/765));


for n=1:length(note)
    t_in{n} = 0:1/(fs/freq_div(n)):10;
    envelope_in{n} = sin(t_in{n}/tau_in);
    modulated{n} = envelope_in{n}.*mfk((fs/freq_div(n)).*(val2(n)-10):(fs/freq_div(n)).*val2(n)); 
    
    p{n} = audioplayer(modulated{n},fs/freq_div(n),24);
end


for n=1:length(note)
    n
    play(p{n},fs)
    pause(2)
end
